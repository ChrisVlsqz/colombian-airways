import 'server-only'

import { and, count, eq, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { registroActividad, reservaCompra, tiquete } from '@/lib/db/schema'
import { liberarCuposPromocion } from '@/lib/reservas/operaciones'

/** Expires reservations and releases their active tickets in one transaction per reservation. */
export async function liberarReservasVencidas(now = new Date()) {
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
