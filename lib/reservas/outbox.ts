import 'server-only'
import { and, asc, eq, lt, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '@/lib/db'
import { ciudad, notificacionCorreo, pasajero, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { EntregaCorreoIncierta, enviarCorreoConfirmacionCompra, enviarCorreoPasabordo, enviarNotificacionTransaccional } from '@/lib/smtp'
import type { ConfirmacionCompraCorreo } from '@/lib/notificaciones'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'

let procesando = false
const MARCADOR_COMPRA_CONFIRMADA = 'SGTA_COMPRA_CONFIRMADA_V1\n'

function leerConfirmacionCompra(cuerpo: string): ConfirmacionCompraCorreo | null {
  if (!cuerpo.startsWith(MARCADOR_COMPRA_CONFIRMADA)) return null
  const valor: unknown = JSON.parse(cuerpo.slice(MARCADOR_COMPRA_CONFIRMADA.length))
  if (!valor || typeof valor !== 'object') throw new Error('La confirmación de compra de la notificación no es válida.')
  const datos = valor as Partial<ConfirmacionCompraCorreo>
  if (typeof datos.clienteNombre !== 'string' || typeof datos.codigoReserva !== 'string'
    || typeof datos.referenciaPago !== 'string' || typeof datos.totalPagado !== 'number' || !Number.isFinite(datos.totalPagado)
    || (datos.metodoPago !== 'SALDO' && datos.metodoPago !== 'TARJETA') || !Array.isArray(datos.tickets)
    || datos.tickets.length === 0 || datos.tickets.length > 100) {
    throw new Error('La confirmación de compra de la notificación está incompleta.')
  }
  for (const ticket of datos.tickets) {
    if (!ticket || typeof ticket.pasajero !== 'string' || typeof ticket.codigoVuelo !== 'string'
      || typeof ticket.origen !== 'string' || typeof ticket.destino !== 'string' || typeof ticket.fechaSalida !== 'string'
      || typeof ticket.horaSalida !== 'string' || typeof ticket.clase !== 'string' || typeof ticket.silla !== 'number') {
      throw new Error('Los detalles de vuelo de la notificación no son válidos.')
    }
  }
  return datos as ConfirmacionCompraCorreo
}

async function enviarNotificacion(row: typeof notificacionCorreo.$inferSelect) {
  const confirmation = leerConfirmacionCompra(row.cuerpo)
  const marker = /Descarga tu pasabordo:.*\/api\/pasabordos\/(\d+)\?token=([a-f0-9]{64})/.exec(row.cuerpo)
  if (confirmation) {
    await enviarCorreoConfirmacionCompra(row.destinatario, row.asunto, confirmation)
    return
  }
  if (!marker) {
    await enviarNotificacionTransaccional(row.destinatario, row.asunto, row.cuerpo)
    return
  }

  const destination = alias(ciudad, `outbox_destination_${marker[1]}`)
  const [boarding] = await db.select({ ticket: tiquete, purchase: reservaCompra, passenger: pasajero, flight: vuelo, origin: ciudad.nombre, originZone: ciudad.zonaHoraria, destination: destination.nombre }).from(tiquete)
    .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
    .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
    .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(eq(tiquete.idTiquete, Number(marker[1]))).limit(1)
  if (!boarding || !boarding.ticket.checkinEn || boarding.ticket.pdfPasabordo !== marker[2]) {
    throw new Error('El pasabordo ya no está disponible para envío.')
  }
  const departure = convertirHoraLocalAInstante(`${boarding.flight.fechaSalida}T${boarding.flight.horaSalida.slice(0, 5)}`, boarding.originZone)
  const fechaSalida = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: boarding.originZone }).format(departure)
  const horaSalida = new Intl.DateTimeFormat('es-CO', { hour: '2-digit', minute: '2-digit', timeZone: boarding.originZone }).format(departure)
  await enviarCorreoPasabordo([row.destinatario, boarding.passenger.correo], row.asunto, row.cuerpo, {
    pasajero: `${boarding.passenger.nombres} ${boarding.passenger.apellidos}`,
    documento: boarding.passenger.documento,
    codigoReserva: boarding.purchase.codigoReserva,
    codigoVuelo: boarding.flight.codigoVuelo,
    origen: boarding.origin,
    destino: boarding.destination,
    fechaSalida,
    horaSalida,
    zonaHoraria: boarding.originZone,
    clase: boarding.ticket.clase,
    silla: boarding.ticket.numeroSilla,
  })
}

async function reclamarNotificacion(id: number) {
  const [row] = await db.update(notificacionCorreo)
    .set({ estado: 'ENVIANDO', intentos: sql`${notificacionCorreo.intentos} + 1` })
    .where(and(eq(notificacionCorreo.idNotificacion, id), eq(notificacionCorreo.estado, 'PENDIENTE'), lt(notificacionCorreo.intentos, 5)))
    .returning()
  return row
}

/** Claim once, then deliver; concurrent immediate sends and cron runs cannot send the same row. */
export async function procesarNotificacionInmediata(id: number) {
  let row: typeof notificacionCorreo.$inferSelect | undefined
  try {
    row = await reclamarNotificacion(id)
  } catch (error) {
    console.error('No se pudo reclamar la notificación; seguirá pendiente para el cron.', error)
    return
  }
  if (!row) return

  try {
    await enviarNotificacion(row)
  } catch (error) {
    const estado = error instanceof EntregaCorreoIncierta
      ? 'RESULTADO_INCIERTO'
      : row.intentos >= 5 ? 'FALLIDO' : 'PENDIENTE'
    console.error(`No fue posible enviar la notificación; estado: ${estado}.`, error)
    try {
      await db.update(notificacionCorreo).set({ estado })
        .where(and(eq(notificacionCorreo.idNotificacion, row.idNotificacion), eq(notificacionCorreo.estado, 'ENVIANDO')))
    } catch (updateError) {
      // Leave ENVIANDO on an uncertain database outcome; retrying could deliver a duplicate.
      console.error('No se pudo actualizar el estado de la notificación reclamada.', updateError)
    }
    return
  }

  try {
    await db.update(notificacionCorreo).set({ estado: 'ENVIADO' })
      .where(and(eq(notificacionCorreo.idNotificacion, row.idNotificacion), eq(notificacionCorreo.estado, 'ENVIANDO')))
  } catch (error) {
    // The SMTP server accepted the message. Keep ENVIANDO rather than risk a duplicate retry.
    console.error('El correo se aceptó, pero no se pudo registrar ENVIADO; no se reintentará automáticamente.', error)
  }
}

export async function procesarNotificacionesCompra() {
  if (procesando) return
  procesando = true
  try {
    const pending = await db.select({ id: notificacionCorreo.idNotificacion }).from(notificacionCorreo)
      .where(and(eq(notificacionCorreo.estado, 'PENDIENTE'), lt(notificacionCorreo.intentos, 5)))
      .orderBy(asc(notificacionCorreo.createdAt)).limit(20)
    for (const row of pending) await procesarNotificacionInmediata(row.id)
  } finally {
    procesando = false
  }
}
