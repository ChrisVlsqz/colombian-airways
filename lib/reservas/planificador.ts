import 'server-only'

import { and, count, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { ciudad, registroActividad, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { liberarCuposPromocion } from '@/lib/reservas/operaciones'
import { ANTICIPACION_MINIMA_COMPRA_MS } from '@/lib/vuelos'

/** Expires reservations and releases their active tickets in one transaction per reservation. */
export async function liberarReservasVencidas(now = new Date()) {
  const salidaLocalAInstante = sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`
  const vigentesCercaDeSalida = await db.select({
    id: reservaCompra.idReservaCompra,
    venceEn: reservaCompra.venceEn,
    // PostgreSQL returns aggregate timestamps from raw SQL as strings by default.
    // Decode explicitly because the reservation expiry logic performs Date arithmetic.
    salida: sql<Date>`MIN(${salidaLocalAInstante})`.mapWith((value) =>
      value instanceof Date ? value : new Date(String(value)),
    ),
  }).from(reservaCompra)
    .innerJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra))
    .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .where(and(
      eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'),
      eq(tiquete.estado, 'ACTIVO'), eq(vuelo.estado, 'PROGRAMADO'),
      lte(salidaLocalAInstante, new Date(now.getTime() + 26 * 60 * 60_000)),
      or(isNull(reservaCompra.venceEn), gt(reservaCompra.venceEn, now)),
    ))
    .groupBy(reservaCompra.idReservaCompra, reservaCompra.venceEn)

  for (const reservation of vigentesCercaDeSalida) {
    if (!reservation.salida) continue
    const salida = reservation.salida instanceof Date ? reservation.salida : new Date(String(reservation.salida))
    if (!Number.isFinite(salida.getTime())) {
      console.error(`Se omitió ajustar el vencimiento de la reserva ${reservation.id}: salida no válida.`)
      continue
    }
    const cutoff = new Date(salida.getTime() - ANTICIPACION_MINIMA_COMPRA_MS)
    if (reservation.venceEn && reservation.venceEn <= cutoff) continue
    await db.update(reservaCompra).set({ venceEn: cutoff })
      .where(and(
        eq(reservaCompra.idReservaCompra, reservation.id),
        eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'),
        or(isNull(reservaCompra.venceEn), gt(reservaCompra.venceEn, cutoff)),
      ))
  }

  const candidates = await db.select({ id: reservaCompra.idReservaCompra }).from(reservaCompra)
    .where(and(eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), lte(reservaCompra.venceEn, now)))
    .orderBy(reservaCompra.venceEn).limit(100)
  let expired = 0

  for (const candidate of candidates) {
    const didExpire = await db.transaction(async (tx) => {
      const [reservation] = await tx.select({ id: reservaCompra.idReservaCompra, code: reservaCompra.codigoReserva, customerId: reservaCompra.clienteId })
        .from(reservaCompra)
        .where(and(eq(reservaCompra.idReservaCompra, candidate.id), eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), lte(reservaCompra.venceEn, now)))
        .for('update').limit(1)
      if (!reservation) return false

      const [activeTickets] = await tx.select({ total: count() }).from(tiquete)
        .where(and(eq(tiquete.reservaCompraId, reservation.id), eq(tiquete.estado, 'ACTIVO')))
      const released = Number(activeTickets?.total ?? 0)
      await tx.update(reservaCompra).set({ estado: 'EXPIRADA' }).where(eq(reservaCompra.idReservaCompra, reservation.id))
      await tx.update(tiquete).set({ estado: 'CANCELADO' })
        .where(and(eq(tiquete.reservaCompraId, reservation.id), eq(tiquete.estado, 'ACTIVO')))
      await liberarCuposPromocion(tx, reservation.id)
      await tx.insert(registroActividad).values({
        userId: reservation.customerId,
        accion: 'RESERVA_EXPIRADA_AUTOMATICAMENTE',
        detalle: `Reserva ${reservation.code} expirada automáticamente. ${released} cupos liberados.`,
      })
      return true
    })
    if (didExpire) expired++
  }

  return { processed: candidates.length, expired }
}
