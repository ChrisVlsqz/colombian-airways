import 'server-only'

import { randomInt, randomUUID } from 'node:crypto'
import { and, asc, count, eq, gt, inArray, isNull, notInArray, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '@/lib/db'
import { ciudad, itinerario, itinerarioSegmento, noticia, parametroSistema, pasajero, promocion, reservaCompra, rutaAerea, tiquete, vuelo } from '@/lib/db/schema'
import { ANTICIPACION_MINIMA_COMPRA_MS, convertirHoraLocalAInstante, cumpleAnticipacionMinima } from '@/lib/vuelos'
import { grupoTieneMenoresSinAdulto, operacionSchema, type OperacionInput, type ViajeroInput } from '@/lib/reservas/reglas'
import { calcularPrecioPromocional } from '@/lib/promociones'

export { operacionSchema, viajeroSchema } from '@/lib/reservas/reglas'

export type VueloOperacion = {
  vuelo: typeof vuelo.$inferSelect
  zonaOrigen: string
  zonaDestino: string
  origen: string
  destino: string
}

export async function obtenerVuelosBloqueados(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], ids: number[]): Promise<VueloOperacion[]> {
  const destino = alias(ciudad, 'destino_operacion')
  const rows = await tx.select({ vuelo, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destino.zonaHoraria, origen: ciudad.nombre, destino: destino.nombre })
    .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(inArray(vuelo.idVuelo, [...new Set(ids)])).orderBy(asc(vuelo.idVuelo)).for('update')
  if (rows.length !== new Set(ids).size) throw new Error('No encontramos uno de los vuelos seleccionados.')
  for (const row of rows) {
    if (row.vuelo.estado !== 'PROGRAMADO') throw new Error(`El vuelo ${row.vuelo.codigoVuelo} no está disponible.`)
    const departure = convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zonaOrigen)
    if (!cumpleAnticipacionMinima(departure)) throw new Error(`El vuelo ${row.vuelo.codigoVuelo} solo admite reservas y compras con más de dos horas de anticipación.`)
  }
  return rows
}

export async function validarTrayecto(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], data: OperacionInput, flights: VueloOperacion[]) {
  const idaIds = data.segmentoIds ?? [data.vueloId]
  const ida = flights.find((row) => row.vuelo.idVuelo === idaIds[0])
  if (!ida) throw new Error('No encontramos el vuelo de ida.')
  const minimumRow = await tx.select({ value: parametroSistema.valor }).from(parametroSistema).where(eq(parametroSistema.clave, 'TIEMPO_MINIMO_ESCALA_MINUTOS')).limit(1)
  const maximumRow = await tx.select({ value: parametroSistema.valor }).from(parametroSistema).where(eq(parametroSistema.clave, 'TIEMPO_MAXIMO_ESCALA_MINUTOS')).limit(1)
  const minConnection = Number(minimumRow[0]?.value ?? 60)
  const maxConnection = Number(maximumRow[0]?.value ?? 360)
  const orderedOutbound = idaIds.map((id) => flights.find((row) => row.vuelo.idVuelo === id)).filter((row): row is VueloOperacion => Boolean(row))
  if (orderedOutbound.length !== idaIds.length) throw new Error('No encontramos todos los vuelos del itinerario.')
  for (let index = 1; index < orderedOutbound.length; index++) {
    const previous = orderedOutbound[index - 1]
    const next = orderedOutbound[index]
    if (previous.vuelo.idCiudadDestino !== next.vuelo.idCiudadOrigen) throw new Error('Los vuelos seleccionados no conectan en la misma ciudad.')
    const arrival = convertirHoraLocalAInstante(`${previous.vuelo.fechaLlegada}T${previous.vuelo.horaLlegada.slice(0, 5)}`, previous.zonaDestino)
    const departure = convertirHoraLocalAInstante(`${next.vuelo.fechaSalida}T${next.vuelo.horaSalida.slice(0, 5)}`, next.zonaOrigen)
    const wait = (departure.getTime() - arrival.getTime()) / 60_000
    if (wait < minConnection || wait > maxConnection) throw new Error(`La conexión debe durar entre ${minConnection} y ${maxConnection} minutos.`)
  }
  if (data.tipoTrayecto === 'COMPLETO') {
    const regresoIds = data.regresoSegmentoIds ?? [data.regresoId!]
    const orderedReturn = regresoIds.map((id) => flights.find((row) => row.vuelo.idVuelo === id)).filter((row): row is VueloOperacion => Boolean(row))
    const end = orderedOutbound.at(-1)!
    if (orderedReturn.length !== regresoIds.length || orderedReturn[0].vuelo.idCiudadOrigen !== end.vuelo.idCiudadDestino || orderedReturn.at(-1)!.vuelo.idCiudadDestino !== ida.vuelo.idCiudadOrigen) {
      throw new Error('El vuelo de regreso debe realizar la ruta inversa.')
    }
    for (let index = 1; index < orderedReturn.length; index++) {
      const previous = orderedReturn[index - 1]
      const next = orderedReturn[index]
      if (previous.vuelo.idCiudadDestino !== next.vuelo.idCiudadOrigen) throw new Error('Los vuelos de regreso no conectan en la misma ciudad.')
      const legArrival = convertirHoraLocalAInstante(`${previous.vuelo.fechaLlegada}T${previous.vuelo.horaLlegada.slice(0, 5)}`, previous.zonaDestino)
      const legDeparture = convertirHoraLocalAInstante(`${next.vuelo.fechaSalida}T${next.vuelo.horaSalida.slice(0, 5)}`, next.zonaOrigen)
      const wait = (legDeparture.getTime() - legArrival.getTime()) / 60_000
      if (wait < minConnection || wait > maxConnection) throw new Error(`La conexión debe durar entre ${minConnection} y ${maxConnection} minutos.`)
    }
    const arrival = convertirHoraLocalAInstante(`${end.vuelo.fechaLlegada}T${end.vuelo.horaLlegada.slice(0, 5)}`, end.zonaDestino)
    const returnDeparture = convertirHoraLocalAInstante(`${orderedReturn[0].vuelo.fechaSalida}T${orderedReturn[0].vuelo.horaSalida.slice(0, 5)}`, orderedReturn[0].zonaOrigen)
    const minimumReturnDeparture = new Date(arrival.getTime() + 12 * 60 * 60_000)
    if (returnDeparture < minimumReturnDeparture) throw new Error('El vuelo de regreso debe salir al menos 12 horas después de la llegada al destino.')
  }
  for (const flight of flights) {
    if (grupoTieneMenoresSinAdulto(data.viajeros, flight.vuelo.fechaSalida)) {
      throw new Error(`El vuelo ${flight.vuelo.codigoVuelo} incluye menores y requiere al menos un viajero adulto.`)
    }
  }
}

export async function registrarPasajeros(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], userId: string, travelers: ViajeroInput[]) {
  const inserted = []
  for (const traveler of travelers) {
    const [existing] = await tx.select({ id: pasajero.idPasajero, userId: pasajero.userId }).from(pasajero).where(eq(pasajero.documento, traveler.documento)).for('update').limit(1)
    if (existing && existing.userId !== userId) throw new Error(`El documento ${traveler.documento} ya pertenece a otro perfil. Contacta soporte para corregirlo.`)
    if (existing) {
      await tx.update(pasajero).set({ nombres: traveler.nombres, apellidos: traveler.apellidos, fechaNacimiento: traveler.fechaNacimiento, genero: traveler.genero, telefono: traveler.telefono, correo: traveler.correo, nombreContacto: traveler.nombreContacto, telefonoContacto: traveler.telefonoContacto }).where(eq(pasajero.idPasajero, existing.id))
      inserted.push(existing.id)
    } else {
      const [row] = await tx.insert(pasajero).values({ ...traveler, userId }).returning({ id: pasajero.idPasajero })
      inserted.push(row.id)
    }
  }
  return inserted
}

export async function validarConteosYDuplicados(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  userId: string,
  flights: VueloOperacion[],
  clase: 'PRIMERA' | 'ECONOMICA',
  passengerIds: number[],
) {
  // Serializa las operaciones del mismo viajero incluso cuando ocurren en vuelos distintos.
  await tx.select({ id: pasajero.idPasajero }).from(pasajero)
    .where(inArray(pasajero.idPasajero, passengerIds)).orderBy(asc(pasajero.idPasajero)).for('update')

  const flightIds = flights.map(({ vuelo: flight }) => flight.idVuelo)
  const selectedWindows = flights.map(({ vuelo: flight, zonaOrigen, zonaDestino }) => ({
    departure: convertirHoraLocalAInstante(`${flight.fechaSalida}T${flight.horaSalida.slice(0, 5)}`, zonaOrigen),
    arrival: convertirHoraLocalAInstante(`${flight.fechaLlegada}T${flight.horaLlegada.slice(0, 5)}`, zonaDestino),
  }))
  const origin = alias(ciudad, 'solapamiento_origen')
  const destination = alias(ciudad, 'solapamiento_destino')
  const now = new Date()
  const reservaQueOcupaCupo = or(
    and(eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')),
    and(eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), gt(reservaCompra.venceEn, now)),
  )!
  const existingTickets = await tx.select({
    documento: pasajero.documento,
    codigo: vuelo.codigoVuelo,
    fechaSalida: vuelo.fechaSalida,
    horaSalida: vuelo.horaSalida,
    fechaLlegada: vuelo.fechaLlegada,
    horaLlegada: vuelo.horaLlegada,
    zonaOrigen: origin.zonaHoraria,
    zonaDestino: destination.zonaHoraria,
  }).from(tiquete)
    .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
    .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
    .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(
      inArray(tiquete.pasajeroId, passengerIds),
      notInArray(tiquete.vueloId, flightIds),
      eq(tiquete.estado, 'ACTIVO'),
      reservaQueOcupaCupo,
    ))

  for (const ticket of existingTickets) {
    const departure = convertirHoraLocalAInstante(`${ticket.fechaSalida}T${ticket.horaSalida.slice(0, 5)}`, ticket.zonaOrigen)
    const arrival = convertirHoraLocalAInstante(`${ticket.fechaLlegada}T${ticket.horaLlegada.slice(0, 5)}`, ticket.zonaDestino)
    if (selectedWindows.some((window) => window.departure <= arrival && departure <= window.arrival)) {
      throw new Error(`El viajero con documento ${ticket.documento} ya tiene un tiquete activo para otro vuelo que se solapa en fecha y hora.`)
    }
  }

  for (const { vuelo: flight } of flights) {
    const capacity = clase === 'PRIMERA' ? flight.capacidadPrimera : flight.capacidadEconomica
    const [active] = await tx.select({ value: count() }).from(tiquete).where(and(eq(tiquete.vueloId, flight.idVuelo), eq(tiquete.clase, clase), eq(tiquete.estado, 'ACTIVO')))
    if (Number(active.value) + passengerIds.length > capacity) {
      throw new Error(`No hay cupos suficientes en ${clase === 'PRIMERA' ? 'primera clase' : 'económica'} para ${flight.codigoVuelo}.`)
    }

    const alreadyForCustomer = await tx.select({ value: count() }).from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
      .where(and(eq(tiquete.vueloId, flight.idVuelo), eq(tiquete.estado, 'ACTIVO'), eq(reservaCompra.clienteId, userId)))
    if (Number(alreadyForCustomer[0]?.value ?? 0) + passengerIds.length > 5) {
      throw new Error(`El máximo es 5 tiquetes por vuelo. Aún puedes agregar ${Math.max(0, 5 - Number(alreadyForCustomer[0]?.value ?? 0))} en ${flight.codigoVuelo}.`)
    }

    const duplicates = await tx.select({ id: tiquete.idTiquete }).from(tiquete)
      .where(and(eq(tiquete.vueloId, flight.idVuelo), eq(tiquete.estado, 'ACTIVO'), inArray(tiquete.pasajeroId, passengerIds))).limit(1)
    if (duplicates.length) throw new Error('Uno de los viajeros ya tiene un tiquete activo para este vuelo.')
  }
}

export async function validarYObtenerTarifa(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], flight: VueloOperacion, clase: 'PRIMERA' | 'ECONOMICA', promoId?: number) {
  if (promoId) {
    const [row] = await tx.select({ promo: promocion, title: noticia.titulo }).from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(eq(promocion.idPromocion, promoId), eq(promocion.idVuelo, flight.vuelo.idVuelo), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))).for('update').limit(1)
    const promoClass = clase === 'PRIMERA' ? 'PRIMERA_CLASE' : 'CLASE_ECONOMICA'
    if (!row || !row.title.startsWith(`Promoción [CLASE=${promoClass}]`)) throw new Error('La promoción venció o ya no tiene cupos. Vuelve a buscar una tarifa vigente.')
    const tarifaBase = clase === 'PRIMERA' ? Number(flight.vuelo.costoPrimera) : Number(flight.vuelo.costoEconomica)
    const valorPromocional = Number(row.promo.valorPromocional)
    const tarifaPromocional = calcularPrecioPromocional(tarifaBase, valorPromocional, row.title)
    if (valorPromocional <= 0 || tarifaPromocional <= 0 || tarifaPromocional >= tarifaBase) throw new Error('La promoción ya no es válida para la tarifa actual.')
    return { valor: tarifaPromocional, promocionId: row.promo.idPromocion }
  }
  return { valor: Number(clase === 'PRIMERA' ? flight.vuelo.costoPrimera : flight.vuelo.costoEconomica), promocionId: null }
}

export async function asignarSillas(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], flight: VueloOperacion, clase: 'PRIMERA' | 'ECONOMICA', passengerIds: number[]) {
  const seats = await tx.select({ value: tiquete.numeroSilla }).from(tiquete).where(and(eq(tiquete.vueloId, flight.vuelo.idVuelo), eq(tiquete.estado, 'ACTIVO')))
  const occupied = new Set(seats.map((seat) => seat.value))
  const from = clase === 'PRIMERA' ? 1 : flight.vuelo.capacidadPrimera + 1
  const to = clase === 'PRIMERA' ? flight.vuelo.capacidadPrimera : flight.vuelo.capacidadPrimera + flight.vuelo.capacidadEconomica
  const available: number[] = []
  for (let seat = from; seat <= to; seat++) if (!occupied.has(seat)) available.push(seat)
  const tickets = []
  for (const passengerId of passengerIds) {
    if (!available.length) throw new Error(`No quedan sillas libres de la clase seleccionada en ${flight.vuelo.codigoVuelo}.`)
    const index = randomInt(available.length)
    tickets.push(available.splice(index, 1)[0])
  }
  return tickets
}

export async function reducirCuposPromocion(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], promocionId: number, cantidad: number) {
  const [updated] = await tx.update(promocion).set({ cuposDisponibles: sql`${promocion.cuposDisponibles} - ${cantidad}` })
    .where(and(eq(promocion.idPromocion, promocionId), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date()), sql`${promocion.cuposDisponibles} >= ${cantidad}`))
    .returning({ id: promocion.idPromocion })
  if (!updated) throw new Error('La promoción ya no tiene cupos suficientes.')
}

export async function liberarCuposPromocion(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], reservationId: number) {
  const promoCounts = await tx.select({ id: tiquete.promocionId, total: count() }).from(tiquete)
    .where(and(eq(tiquete.reservaCompraId, reservationId), sql`${tiquete.promocionId} IS NOT NULL`)).groupBy(tiquete.promocionId)
  for (const row of promoCounts) if (row.id) await tx.update(promocion).set({ cuposDisponibles: sql`LEAST(${promocion.cuposCubiertos}, ${promocion.cuposDisponibles} + ${row.total})` }).where(eq(promocion.idPromocion, row.id))
}

/** Creates the persisted reservation after an authenticated customer confirms the temporary intent. */
export async function crearReservaPersistida(userId: string, data: OperacionInput) {
  return db.transaction(async (tx) => {
    const idaIds = data.segmentoIds ?? [data.vueloId]
    const regresoIds = data.tipoTrayecto === 'COMPLETO' ? (data.regresoSegmentoIds ?? [data.regresoId!]) : []
    const legs = [
      ...idaIds.map((id, index) => ({ id, tramo: 'IDA' as const, secuencia: index + 1 })),
      ...regresoIds.map((id, index) => ({ id, tramo: 'REGRESO' as const, secuencia: index + 1 })),
    ]
    const flightRows = await obtenerVuelosBloqueados(tx, legs.map((leg) => leg.id))
    await validarTrayecto(tx, data, flightRows)
    const passengerIds = await registrarPasajeros(tx, userId, data.viajeros)
    await validarConteosYDuplicados(tx, userId, flightRows, data.clase, passengerIds)

    const now = Date.now()
    const latestFlightExpiry = Math.min(...flightRows.map((row) => {
      const departure = convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zonaOrigen)
      return departure.getTime() - ANTICIPACION_MINIMA_COMPRA_MS
    }))
    const expiresAt = new Date(Math.min(now + 24 * 60 * 60 * 1000, latestFlightExpiry))
    if (expiresAt <= new Date()) throw new Error('La reserva debe crearse con más de dos horas de anticipación y vencerá dos horas antes del vuelo.')

    const fares = []
    for (const leg of legs) {
      const flight = flightRows.find((row) => row.vuelo.idVuelo === leg.id)!
      const fare = await validarYObtenerTarifa(tx, flight, data.clase, leg.id === data.vueloId ? data.promoId : undefined)
      fares.push({ leg, flight, fare })
    }
    const total = fares.reduce((sum, row) => sum + row.fare.valor * passengerIds.length, 0)
    const reservationCode = `SGTA-RSV-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`
    const [reservation] = await tx.insert(reservaCompra).values({
      codigoReserva: reservationCode,
      clienteId: userId,
      tipo: 'RESERVA',
      tipoTrayecto: data.tipoTrayecto,
      estado: 'VIGENTE',
      venceEn: expiresAt,
      valorTotal: total.toFixed(2),
    }).returning({ id: reservaCompra.idReservaCompra, codigo: reservaCompra.codigoReserva })

    for (const direction of ['IDA', 'REGRESO'] as const) {
      const directionLegs = legs.filter((leg) => leg.tramo === direction)
      if (!directionLegs.length) continue
      const firstFlight = flightRows.find((row) => row.vuelo.idVuelo === directionLegs[0].id)!
      const lastFlight = flightRows.find((row) => row.vuelo.idVuelo === directionLegs.at(-1)!.id)!
      const [savedItinerary] = await tx.insert(itinerario).values({ reservaCompraId: reservation.id, tramo: direction, origenId: firstFlight.vuelo.idCiudadOrigen, destinoId: lastFlight.vuelo.idCiudadDestino }).returning({ id: itinerario.idItinerario })
      await tx.insert(itinerarioSegmento).values(directionLegs.map((leg) => ({ itinerarioId: savedItinerary.id, vueloId: leg.id, secuencia: leg.secuencia })))
    }

    for (const row of fares) {
      const seats = await asignarSillas(tx, row.flight, data.clase, passengerIds)
      await tx.insert(tiquete).values(passengerIds.map((passengerId, index) => ({
        reservaCompraId: reservation.id,
        pasajeroId: passengerId,
        vueloId: row.flight.vuelo.idVuelo,
        tramo: row.leg.tramo,
        clase: data.clase,
        numeroSilla: seats[index],
        estado: 'ACTIVO',
        valorPagado: row.fare.valor.toFixed(2),
        promocionId: row.fare.promocionId,
      })))
      if (row.fare.promocionId) await reducirCuposPromocion(tx, row.fare.promocionId, passengerIds.length)
    }
    return reservation
  })
}
