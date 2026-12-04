import { createHmac, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '@/lib/db'
import { ciudad, pasajero, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { generarPasabordo } from '@/lib/pasabordo-pdf'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'

export const runtime = 'nodejs'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params
  const id = Number(rawId), token = new URL(request.url).searchParams.get('token') ?? ''
  if (!Number.isSafeInteger(id) || id <= 0 || !/^[a-f0-9]{64}$/.test(token)) return new Response('Pasabordo no disponible.', { status: 404 })
  const [row] = await db.select({ ticket: tiquete, purchase: reservaCompra, passenger: pasajero, flight: vuelo, origin: ciudad.nombre, originZone: ciudad.zonaHoraria })
    .from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .where(eq(tiquete.idTiquete, id)).limit(1)
  if (!row || !row.ticket.checkinEn || row.ticket.estado !== 'ACTIVO' || row.purchase.estado !== 'PAGADA') return new Response('Pasabordo no disponible.', { status: 404 })
  const expected = createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? 'sgta-pasabordo').update(`${id}:${row.passenger.documento}`).digest('hex')
  const actualBuffer = Buffer.from(token), expectedBuffer = Buffer.from(expected)
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer) || token !== row.ticket.pdfPasabordo) return new Response('Pasabordo no disponible.', { status: 404 })
  const destinationAlias = alias(ciudad, 'pasabordo_descarga_destino')
  const [destination] = await db.select({ name: destinationAlias.nombre }).from(destinationAlias).where(eq(destinationAlias.idCiudad, row.flight.idCiudadDestino)).limit(1)
  if (!destination) return new Response('Pasabordo no disponible.', { status: 404 })
  const departure = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0,5)}`, row.originZone)
  const fechaSalida = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: row.originZone }).format(departure)
  const horaSalida = new Intl.DateTimeFormat('es-CO', { hour: '2-digit', minute: '2-digit', timeZone: row.originZone }).format(departure)
  const bytes = generarPasabordo({ pasajero: `${row.passenger.nombres} ${row.passenger.apellidos}`, documento: row.passenger.documento, codigoReserva: row.purchase.codigoReserva, codigoVuelo: row.flight.codigoVuelo, origen: row.origin, destino: destination.name, fechaSalida, horaSalida, zonaHoraria: row.originZone, clase: row.ticket.clase, silla: row.ticket.numeroSilla })
  return new Response(bytes, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="pasabordo-${row.flight.codigoVuelo}.pdf"`, 'Cache-Control': 'private, no-store' } })
}
