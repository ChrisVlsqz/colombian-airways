'use server'

import { and, asc, eq, gt, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { db } from '@/lib/db'
import { busquedaRegistrada, ciudad, noticia, parametroSistema, promocion, rutaAerea, vuelo } from '@/lib/db/schema'
import { ANTICIPACION_MINIMA_COMPRA_MS, convertirHoraLocalAInstante, cumpleAnticipacionMinima, fechaHoyEnBogota } from '@/lib/vuelos'
import { obtenerUsuarioActual } from '@/lib/session'
import { guardarIntencionReserva, obtenerOCrearSesionVisitante, vincularSesionVisitante, type IntencionReserva } from '@/lib/visitor-session'
import { obtenerOcupacionVuelos } from '@/lib/reservas/disponibilidad'
import { construirItinerariosEscala, hubsParaEscala, type SegmentoProgramado } from '@/lib/vuelos/red-aerea'
import { archivarVuelosRealizados } from '@/lib/archivar-vuelos'
import { liberarReservasVencidas } from '@/lib/reservas/planificador'
import { calcularPrecioPromocional } from '@/lib/promociones'

function desplazarFecha(fecha: string, dias: number) {
  const [year, month, day] = fecha.split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1, day + dias))
  return value.toISOString().slice(0, 10)
}
function aniversarioFecha(fecha: string) {
  const [year, month, day] = fecha.split('-').map(Number)
  const value = new Date(Date.UTC(year + 1, month - 1, day))
  return value.toISOString().slice(0, 10)
}

const esquemaBusqueda = z.object({
  codigo: z.string().trim().max(30).optional(),
  origenId: z.coerce.number().int().positive().optional(),
  destinoId: z.coerce.number().int().positive().optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa una fecha de salida válida.').optional(),
  horaDesde: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una hora inicial válida.').optional(),
  horaHasta: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una hora final válida.').optional(),
  costoMinimo: z.coerce.number().finite().nonnegative().optional(),
  costoMaximo: z.coerce.number().finite().nonnegative().optional(),
  tipo: z.enum(['NACIONAL', 'INTERNACIONAL']).optional(),
}).superRefine((data, context) => {
  if (data.origenId && data.destinoId && data.origenId === data.destinoId) context.addIssue({ code: 'custom', path: ['destinoId'], message: 'El origen y el destino deben ser distintos.' })
  if (data.horaDesde && data.horaHasta && data.horaDesde > data.horaHasta) context.addIssue({ code: 'custom', path: ['horaHasta'], message: 'La hora final debe ser posterior a la inicial.' })
  if (data.costoMinimo !== undefined && data.costoMaximo !== undefined && data.costoMinimo > data.costoMaximo) context.addIssue({ code: 'custom', path: ['costoMaximo'], message: 'El precio máximo debe ser igual o mayor al precio mínimo.' })
  if (data.fecha) {
    const [y, m, d] = data.fecha.split('-').map(Number)
    const valid = new Date(Date.UTC(y, m - 1, d))
    if (valid.getUTCFullYear() !== y || valid.getUTCMonth() + 1 !== m || valid.getUTCDate() !== d) context.addIssue({ code: 'custom', path: ['fecha'], message: 'La fecha de salida no es válida.' })
    else if (data.fecha < fechaHoyEnBogota()) context.addIssue({ code: 'custom', path: ['fecha'], message: 'La fecha de salida no puede ser anterior a hoy.' })
  }
})

function normalizarBusqueda(formData: FormData) {
  const raw = Object.fromEntries(formData.entries())
  for (const [key, value] of Object.entries(raw)) if (value === '') delete raw[key]
  return esquemaBusqueda.safeParse(raw)
}

export type VueloEncontrado = {
  id: number; codigo: string; tipo: string; origenId: number; destinoId: number; origen: string; destino: string
  fechaSalida: string; horaSalida: string; fechaLlegada: string; horaLlegada: string; duracion: number; costo: string; costoEconomica: string; costoPrimera: string
  capacidadPrimera: number; capacidadEconomica: number; disponiblesPrimera: number; disponiblesEconomica: number; imagenDestino: string | null; zonaOrigen: string; zonaDestino: string
  promociones: { id: number; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; tarifa: string; cupos: number; expiracion: string }[]
}

export type ItinerarioEncontrado = Omit<VueloEncontrado, 'id' | 'codigo'> & { id: string; codigo: string; vueloIds: number[]; escala: string; esperaMinutos: number }
export type ResultadoBusqueda = { success: boolean; message?: string; vuelos?: VueloEncontrado[]; itinerarios?: ItinerarioEncontrado[] }

async function buscarItinerarios(d: FiltrosBusqueda): Promise<ItinerarioEncontrado[]> {
  if (!d.origenId || !d.destinoId || d.origenId === d.destinoId) return []
  const cities = await db.select({ idCiudad: ciudad.idCiudad, nombre: ciudad.nombre, pais: ciudad.pais, categoriaConectividad: ciudad.categoriaConectividad, esDestinoInternacional: ciudad.esDestinoInternacional })
    .from(ciudad)
  const cityById = new Map(cities.map((city) => [city.idCiudad, city]))
  const origin = cityById.get(d.origenId)
  const destination = cityById.get(d.destinoId)
  if (!origin || !destination) return []
  const asNetworkCity = (city: typeof cities[number]) => ({ id: city.idCiudad, nombre: city.nombre, pais: city.pais, categoria: city.categoriaConectividad as 'HUB_NACIONAL' | 'HUB_INTERNACIONAL' | 'IMPORTANTE_TURISTICA' | 'SECUNDARIA' | 'INTERNACIONAL', destinoInternacional: city.esDestinoInternacional })
  const hubs = hubsParaEscala(asNetworkCity(origin), asNetworkCity(destination), cities.find((city) => city.nombre === 'Bogotá' && city.pais === 'Colombia') ? asNetworkCity(cities.find((city) => city.nombre === 'Bogotá' && city.pais === 'Colombia')!) : undefined, cities.find((city) => city.nombre === 'Medellín' && city.pais === 'Colombia') ? asNetworkCity(cities.find((city) => city.nombre === 'Medellín' && city.pais === 'Colombia')!) : undefined, cities.map(asNetworkCity))
  if (!hubs.length) return []

  const fromCity = alias(ciudad, 'itinerario_busqueda_origen')
  const toCity = alias(ciudad, 'itinerario_busqueda_destino')
  const date = d.fecha ?? fechaHoyEnBogota()
  const hubIds = hubs.map((hub) => hub.id)
  const rows = await db.select({ flight: vuelo, originId: fromCity.idCiudad, destinationId: toCity.idCiudad, origin: fromCity.nombre, destination: toCity.nombre, image: toCity.imagenUrl, originZone: fromCity.zonaHoraria, destinationZone: toCity.zonaHoraria })
    .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
    .innerJoin(fromCity, eq(fromCity.idCiudad, vuelo.idCiudadOrigen)).innerJoin(toCity, eq(toCity.idCiudad, vuelo.idCiudadDestino))
    .where(and(
      eq(vuelo.estado, 'PROGRAMADO'),
      eq(vuelo.fechaSalida, date),
      eq(rutaAerea.activa, true),
      or(
        and(eq(vuelo.idCiudadOrigen, d.origenId), inArray(vuelo.idCiudadDestino, hubIds)),
        and(inArray(vuelo.idCiudadOrigen, hubIds), eq(vuelo.idCiudadDestino, d.destinoId)),
      ),
      inArray(vuelo.tipo, origin.pais === destination.pais ? ['NACIONAL'] : ['NACIONAL', 'INTERNACIONAL']),
    ))
    .orderBy(asc(vuelo.horaSalida))
  const occupancy = await obtenerOcupacionVuelos(rows.map(({ flight }) => flight.idVuelo))
  const ahora = new Date()
  const seatData = new Map<number, { first: number; economy: number; priceFirst: number; priceEconomy: number; departure: Date; arrival: Date }>()
  const segments: SegmentoProgramado[] = []
  for (const row of rows) {
    const departure = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.originZone)
    const arrival = convertirHoraLocalAInstante(`${row.flight.fechaLlegada}T${row.flight.horaLlegada.slice(0, 5)}`, row.destinationZone)
    if (!cumpleAnticipacionMinima(departure, ahora)) continue
    const booked = occupancy.get(row.flight.idVuelo) ?? { PRIMERA: 0, ECONOMICA: 0 }
    const first = Math.max(0, row.flight.capacidadPrimera - booked.PRIMERA)
    const economy = Math.max(0, row.flight.capacidadEconomica - booked.ECONOMICA)
    seatData.set(row.flight.idVuelo, { first, economy, priceFirst: Number(row.flight.costoPrimera), priceEconomy: Number(row.flight.costoEconomica), departure, arrival })
    segments.push({ vueloId: row.flight.idVuelo, origenId: row.originId, destinoId: row.destinationId, salida: departure, llegada: arrival })
  }
  const parameterRows = await db.select({ key: parametroSistema.clave, value: parametroSistema.valor }).from(parametroSistema)
    .where(inArray(parametroSistema.clave, ['TIEMPO_MINIMO_ESCALA_MINUTOS', 'TIEMPO_MAXIMO_ESCALA_MINUTOS']))
  const values = new Map(parameterRows.map((row) => [row.key, Number(row.value)]))
  const connections = construirItinerariosEscala(d.origenId, d.destinoId, hubs.map((hub) => hub.id), segments, values.get('TIEMPO_MINIMO_ESCALA_MINUTOS') || 60, values.get('TIEMPO_MAXIMO_ESCALA_MINUTOS') || 360)
  const flightById = new Map(rows.map((row) => [row.flight.idVuelo, row]))
  const result: ItinerarioEncontrado[] = []
  for (const connection of connections) {
    const [firstSegment, lastSegment] = connection.segmentos
    const firstRow = flightById.get(firstSegment.vueloId)!
    const lastRow = flightById.get(lastSegment.vueloId)!
    const tipoItinerario = destination.pais === origin.pais ? 'NACIONAL' : 'INTERNACIONAL'
    if (d.tipo && d.tipo !== tipoItinerario) continue
    const firstSeats = Math.min(...connection.segmentos.map((segment) => seatData.get(segment.vueloId)?.first ?? 0))
    const economySeats = Math.min(...connection.segmentos.map((segment) => seatData.get(segment.vueloId)?.economy ?? 0))
    if (firstSeats <= 0 && economySeats <= 0) continue
    const firstPrice = connection.segmentos.reduce((sum, segment) => sum + (seatData.get(segment.vueloId)?.priceFirst ?? 0), 0)
    const economyPrice = connection.segmentos.reduce((sum, segment) => sum + (seatData.get(segment.vueloId)?.priceEconomy ?? 0), 0)
    const prices = [firstSeats > 0 ? firstPrice : undefined, economySeats > 0 ? economyPrice : undefined].filter((price): price is number => price !== undefined)
    const lowest = Math.min(...prices)
    if (d.horaDesde && firstSegment.salida.toLocaleTimeString('en-GB', { timeZone: firstRow.originZone, hour: '2-digit', minute: '2-digit' }) < d.horaDesde) continue
    if (d.horaHasta && firstSegment.salida.toLocaleTimeString('en-GB', { timeZone: firstRow.originZone, hour: '2-digit', minute: '2-digit' }) > d.horaHasta) continue
    if (d.costoMinimo !== undefined && lowest < d.costoMinimo) continue
    if (d.costoMaximo !== undefined && lowest > d.costoMaximo) continue
    const escala = cityById.get(firstSegment.destinoId)?.nombre ?? ''
    const flightIds = connection.segmentos.map((segment) => segment.vueloId)
    result.push({
      id: `it-${flightIds.join('-')}`, codigo: connection.segmentos.map((segment) => flightById.get(segment.vueloId)!.flight.codigoVuelo).join(' / '),
      vueloIds: flightIds, tipo: tipoItinerario,
      origenId: d.origenId, destinoId: d.destinoId, origen: firstRow.origin, destino: lastRow.destination,
      fechaSalida: firstRow.flight.fechaSalida, horaSalida: firstRow.flight.horaSalida, fechaLlegada: lastRow.flight.fechaLlegada, horaLlegada: lastRow.flight.horaLlegada,
      duracion: connection.duracionTotalMinutos, costo: String(lowest), costoEconomica: String(economyPrice), costoPrimera: String(firstPrice),
      capacidadPrimera: firstSeats, capacidadEconomica: economySeats, disponiblesPrimera: firstSeats, disponiblesEconomica: economySeats,
      imagenDestino: lastRow.image, zonaOrigen: firstRow.originZone, zonaDestino: lastRow.destinationZone, promociones: [],
      escala, esperaMinutos: connection.esperaMinutos,
    })
    if (result.length >= 100) break
  }
  return result
}

type FiltrosBusqueda = z.infer<typeof esquemaBusqueda>

async function ejecutarBusqueda(d: FiltrosBusqueda, registrar: boolean): Promise<ResultadoBusqueda> {
  try {
    if (registrar) {
      await liberarReservasVencidas()
      await archivarVuelosRealizados()
    }
    const usuario = registrar ? await obtenerUsuarioActual() : null
    const condiciones = [eq(vuelo.estado, 'PROGRAMADO')]
    if (d.codigo) condiciones.push(ilike(vuelo.codigoVuelo, `%${d.codigo}%`))
    if (d.origenId) condiciones.push(eq(vuelo.idCiudadOrigen, d.origenId))
    if (d.destinoId) condiciones.push(eq(vuelo.idCiudadDestino, d.destinoId))
    if (d.fecha) condiciones.push(eq(vuelo.fechaSalida, d.fecha))
    if (d.horaDesde) condiciones.push(gte(vuelo.horaSalida, `${d.horaDesde}:00`))
    if (d.horaHasta) condiciones.push(lte(vuelo.horaSalida, `${d.horaHasta}:59`))
    if (d.costoMinimo !== undefined || d.costoMaximo !== undefined) {
      const precioEconomica = [d.costoMinimo !== undefined ? gte(vuelo.costoEconomica, d.costoMinimo.toFixed(2)) : undefined, d.costoMaximo !== undefined ? lte(vuelo.costoEconomica, d.costoMaximo.toFixed(2)) : undefined].filter((condition): condition is NonNullable<typeof condition> => Boolean(condition))
      const precioPrimera = [d.costoMinimo !== undefined ? gte(vuelo.costoPrimera, d.costoMinimo.toFixed(2)) : undefined, d.costoMaximo !== undefined ? lte(vuelo.costoPrimera, d.costoMaximo.toFixed(2)) : undefined].filter((condition): condition is NonNullable<typeof condition> => Boolean(condition))
      condiciones.push(or(and(...precioEconomica), and(...precioPrimera))!)
    }
    if (d.tipo) condiciones.push(eq(vuelo.tipo, d.tipo))
    const destinoAlias = alias(ciudad, 'resultado_ciudad_destino')
    const salidaInstante = sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`
    condiciones.push(gt(salidaInstante, new Date(Date.now() + ANTICIPACION_MINIMA_COMPRA_MS)))
    // La consulta de conexiones no depende de los vuelos directos; ejecútalas en paralelo.
    const itinerariosPromise = buscarItinerarios(d)
    const rows = await db.select({ vuelo, origen: ciudad.nombre, destino: destinoAlias.nombre, imagenDestino: destinoAlias.imagenUrl, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destinoAlias.zonaHoraria })
      .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
      .innerJoin(destinoAlias, eq(destinoAlias.idCiudad, vuelo.idCiudadDestino))
      .where(and(...condiciones)).orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)).limit(d.origenId && d.destinoId ? 250 : 100)
    const futuros = rows.filter((row) => {
      try { return cumpleAnticipacionMinima(convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zonaOrigen)) }
      catch { return false }
    })
    const ocupacion = await obtenerOcupacionVuelos(futuros.map(({ vuelo: flight }) => flight.idVuelo))
    const disponibles = futuros.map((row) => {
      const ocupados = ocupacion.get(row.vuelo.idVuelo) ?? { PRIMERA: 0, ECONOMICA: 0 }
      return {
        ...row,
        disponiblesPrimera: Math.max(0, row.vuelo.capacidadPrimera - ocupados.PRIMERA),
        disponiblesEconomica: Math.max(0, row.vuelo.capacidadEconomica - ocupados.ECONOMICA),
      }
    }).filter((row) => row.disponiblesPrimera > 0 || row.disponiblesEconomica > 0)

    if (registrar && (usuario?.rol === 'cliente' || !usuario)) {
      const sesionVisitante = await obtenerOCrearSesionVisitante()
      if (usuario) await vincularSesionVisitante(usuario.id)
      await db.insert(busquedaRegistrada).values({
        idSesion: sesionVisitante.id,
        userId: usuario?.rol === 'cliente' ? usuario.id : null,
        idCiudadOrigen: d.origenId ?? null, idCiudadDestino: d.destinoId ?? null, fechaSalida: d.fecha ?? null,
        costoMinimo: d.costoMinimo?.toFixed(2) ?? null, costoMaximo: d.costoMaximo?.toFixed(2) ?? null, tipoVuelo: d.tipo ?? null,
      })
    }
    const promociones = disponibles.length ? await db.select({ promo: promocion, titulo: noticia.titulo })
      .from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(inArray(promocion.idVuelo, disponibles.map((r) => r.vuelo.idVuelo)), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))) : []
    const resultado = disponibles.map(({ vuelo: f, origen, destino, imagenDestino, zonaOrigen, zonaDestino, disponiblesPrimera, disponiblesEconomica }) => ({
      id: f.idVuelo, codigo: f.codigoVuelo, tipo: f.tipo, origenId: f.idCiudadOrigen, destinoId: f.idCiudadDestino, origen, destino,
      fechaSalida: f.fechaSalida, horaSalida: f.horaSalida, fechaLlegada: f.fechaLlegada, horaLlegada: f.horaLlegada,
      duracion: f.duracionMinutos, costo: f.costoPorPersona, costoEconomica: f.costoEconomica, costoPrimera: f.costoPrimera, capacidadPrimera: f.capacidadPrimera,
      capacidadEconomica: f.capacidadEconomica, disponiblesPrimera, disponiblesEconomica, imagenDestino, zonaOrigen, zonaDestino,
      promociones: promociones.filter((p) => p.promo.idVuelo === f.idVuelo).flatMap((p) => {
        const match = /^Promoción \[CLASE=(PRIMERA_CLASE|CLASE_ECONOMICA)\]/.exec(p.titulo)
        const clase = match?.[1] as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA' | undefined
        const base = clase === 'PRIMERA_CLASE' ? Number(f.costoPrimera) : Number(f.costoEconomica)
        return clase ? [{ id: p.promo.idPromocion, clase, tarifa: String(calcularPrecioPromocional(base, Number(p.promo.valorPromocional), p.titulo)), cupos: p.promo.cuposDisponibles, expiracion: p.promo.fechaExpiracion.toISOString() }] : []
      }),
    }))
    const itinerarios = await itinerariosPromise
    const cantidad = resultado.length + itinerarios.length
    return { success: true, vuelos: resultado, itinerarios, message: cantidad ? `${resultado.length} vuelo(s) directo(s) y ${itinerarios.length} itinerario(s) con escala.` : 'No encontramos vuelos ni conexiones con esos criterios. Prueba ampliar la búsqueda.' }
  } catch (error) {
    console.error('Error en búsqueda multicriterio', error)
    return { success: false, message: 'No fue posible realizar la búsqueda en este momento.' }
  }
}

export async function buscarVuelosMulticriterio(formData: FormData, registrar = true): Promise<ResultadoBusqueda> {
  const parsed = normalizarBusqueda(formData)
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los filtros de búsqueda.' }
  return ejecutarBusqueda(parsed.data, registrar)
}

/** HU-36: muestra el inventario inicial sin registrar una búsqueda vacía. */
export async function vuelosInicialesDisponibles(): Promise<ResultadoBusqueda> {
  // La vista inicial solo muestra una muestra de hoy; limitarla por fecha
  // permite aprovechar vuelo_estado_fecha_idx y evita recorrer todo el calendario.
  return ejecutarBusqueda({ fecha: fechaHoyEnBogota() }, false)
}

/** Consulta vuelos e itinerarios de regreso sin registrar una búsqueda pública. */
export async function buscarVuelosDeRegreso(input: { origenId: number; destinoId: number; fecha: string; clase: 'ECONOMICA' | 'PRIMERA'; salidaMinima?: Date }) {
  const parsed = esquemaBusqueda.safeParse({ origenId: input.origenId, destinoId: input.destinoId, fecha: input.fecha })
  if (!parsed.success || input.clase !== 'ECONOMICA' && input.clase !== 'PRIMERA') return { success: false as const, message: 'Revisa la fecha del vuelo de regreso.', vuelos: [] }
  try {
    const origin = alias(ciudad, 'regreso_busqueda_origen')
    const destination = alias(ciudad, 'regreso_busqueda_destino')
    const conditions = [eq(vuelo.idCiudadOrigen, input.origenId), eq(vuelo.idCiudadDestino, input.destinoId), eq(vuelo.fechaSalida, input.fecha), eq(vuelo.estado, 'PROGRAMADO'), eq(rutaAerea.activa, true)]
    if (input.salidaMinima) conditions.push(gte(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${origin.zonaHoraria}`, input.salidaMinima))
    const rows = await db.select({ flight: vuelo, origin: origin.nombre, destination: destination.nombre, originZone: origin.zonaHoraria, destinationZone: destination.zonaHoraria })
      .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
      .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
      .where(and(...conditions))
      .orderBy(asc(vuelo.horaSalida)).limit(100)
    const occupancy = await obtenerOcupacionVuelos(rows.map(({ flight }) => flight.idVuelo))
    const vuelos = rows.filter(({ flight, originZone }) => {
      const departure = convertirHoraLocalAInstante(`${flight.fechaSalida}T${flight.horaSalida.slice(0, 5)}`, originZone)
      const booked = occupancy.get(flight.idVuelo)?.[input.clase] ?? 0
      return cumpleAnticipacionMinima(departure) && flight[`capacidad${input.clase === 'PRIMERA' ? 'Primera' : 'Economica'}`] > booked
    }).map(({ flight, origin, destination, originZone, destinationZone }) => ({
      id: flight.idVuelo, vueloIds: [flight.idVuelo], codigo: flight.codigoVuelo, origen: origin, destino: destination, fechaSalida: flight.fechaSalida,
      horaSalida: flight.horaSalida, fechaLlegada: flight.fechaLlegada, horaLlegada: flight.horaLlegada,
      duracion: flight.duracionMinutos, escalas: 0, precio: input.clase === 'PRIMERA' ? flight.costoPrimera : flight.costoEconomica,
      clase: input.clase, zonaOrigen: originZone, zonaDestino: destinationZone,
    }))
    const itinerarios = await buscarItinerarios(parsed.data)
    const conexiones = itinerarios.filter((itinerary) => {
      const departure = convertirHoraLocalAInstante(`${itinerary.fechaSalida}T${itinerary.horaSalida.slice(0, 5)}`, itinerary.zonaOrigen)
      return (!input.salidaMinima || departure >= input.salidaMinima)
        && (input.clase === 'PRIMERA' ? itinerary.disponiblesPrimera > 0 : itinerary.disponiblesEconomica > 0)
    }).map((itinerary) => ({
      id: itinerary.vueloIds[0], vueloIds: itinerary.vueloIds, codigo: itinerary.codigo, origen: itinerary.origen, destino: itinerary.destino,
      fechaSalida: itinerary.fechaSalida, horaSalida: itinerary.horaSalida, fechaLlegada: itinerary.fechaLlegada, horaLlegada: itinerary.horaLlegada,
      duracion: itinerary.duracion, escalas: itinerary.vueloIds.length - 1,
      precio: input.clase === 'PRIMERA' ? itinerary.costoPrimera : itinerary.costoEconomica, clase: input.clase,
      zonaOrigen: itinerary.zonaOrigen, zonaDestino: itinerary.zonaDestino,
    }))
    return { success: true as const, vuelos: [...vuelos, ...conexiones].sort((a, b) => `${a.fechaSalida}T${a.horaSalida}`.localeCompare(`${b.fechaSalida}T${b.horaSalida}`)) }
  } catch (error) {
    console.error('Error buscando vuelos de regreso', error)
    return { success: false as const, message: 'No fue posible consultar los vuelos de regreso.', vuelos: [] }
  }
}

export async function buscarVuelosDeRegresoConLimites(input: { origenId: number; destinoId: number; fecha: string; vueloIdIda: number; vueloIdsIda?: number[]; clase: 'ECONOMICA' | 'PRIMERA' }) {
  const outboundIds = input.vueloIdsIda?.length ? input.vueloIdsIda : [input.vueloIdIda]
  if (outboundIds.some((id) => !Number.isSafeInteger(id) || id <= 0) || new Set(outboundIds).size !== outboundIds.length) return { success: true as const, vuelos: [] }
  const destination = alias(ciudad, 'limite_regreso_destino')
  const outboundRows = await db.select({ flight: vuelo, originId: ciudad.idCiudad, destinationId: destination.idCiudad, originZone: ciudad.zonaHoraria, destinationZone: destination.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(inArray(vuelo.idVuelo, outboundIds), eq(vuelo.estado, 'PROGRAMADO')))
  const orderedOutbound = outboundIds.map((id) => outboundRows.find((row) => row.flight.idVuelo === id))
  if (orderedOutbound.some((row) => !row) || orderedOutbound[0]!.originId !== input.destinoId || orderedOutbound.at(-1)!.destinationId !== input.origenId) return { success: true as const, vuelos: [] }
  for (let index = 1; index < orderedOutbound.length; index++) if (orderedOutbound[index - 1]!.destinationId !== orderedOutbound[index]!.originId) return { success: true as const, vuelos: [] }
  const outbound = orderedOutbound.at(-1)!
  const arrival = convertirHoraLocalAInstante(`${outbound.flight.fechaLlegada}T${outbound.flight.horaLlegada.slice(0, 5)}`, outbound.destinationZone)
  const salidaMinima = new Date(arrival.getTime() + 12 * 60 * 60_000)
  const maximumDate = aniversarioFecha(orderedOutbound[0]!.flight.fechaSalida)
  const minParts = new Intl.DateTimeFormat('en-CA', { timeZone: outbound.destinationZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(salidaMinima)
  const minLocalDate = `${minParts.find((part) => part.type === 'year')?.value}-${minParts.find((part) => part.type === 'month')?.value}-${minParts.find((part) => part.type === 'day')?.value}`
  if (input.fecha < minLocalDate || input.fecha > maximumDate) return { success: true as const, vuelos: [] }
  return buscarVuelosDeRegreso({ origenId: input.origenId, destinoId: input.destinoId, fecha: input.fecha, clase: input.clase, salidaMinima })
}

export async function crearIntencionReserva(intencion: IntencionReserva) {
  const usuario = await obtenerUsuarioActual()
  if (usuario && usuario.rol !== 'cliente') return { success: false, message: 'La reserva está disponible para clientes.' }
  const flightIds = intencion.vueloIds ?? [intencion.vueloId]
  if (!Number.isSafeInteger(intencion.vueloId) || intencion.vueloId <= 0 || !Array.isArray(flightIds) || flightIds.length < 1 || flightIds.length > 2 || flightIds[0] !== intencion.vueloId || new Set(flightIds).size !== flightIds.length || flightIds.some((id) => !Number.isSafeInteger(id) || id <= 0) || !['PRIMERA_CLASE', 'CLASE_ECONOMICA'].includes(intencion.clase) || !['RESERVAR', 'COMPRAR'].includes(intencion.accion ?? 'RESERVAR') || (intencion.promocionId !== null && (!Number.isSafeInteger(intencion.promocionId) || intencion.promocionId <= 0))) {
    return { success: false, message: 'La selección de vuelo no es válida.' }
  }
  try {
    const destination = alias(ciudad, 'intencion_destino')
    const rows = await db.select({ flight: vuelo, originZone: ciudad.zonaHoraria, destinationZone: destination.zonaHoraria })
      .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
      .where(and(inArray(vuelo.idVuelo, flightIds), eq(vuelo.estado, 'PROGRAMADO')))
    const ordered = flightIds.map((id) => rows.find((row) => row.flight.idVuelo === id))
    if (ordered.some((row) => !row)) return { success: false, message: 'Uno de los vuelos ya no tiene una ruta activa permitida.' }
    for (const row of ordered as NonNullable<typeof ordered[number]>[]) {
      if (!cumpleAnticipacionMinima(convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.originZone))) return { success: false, message: 'Solo puedes reservar o comprar vuelos con más de dos horas de anticipación.' }
    }
    if (ordered.length > 1) {
      const [first, second] = ordered as [NonNullable<typeof ordered[number]>, NonNullable<typeof ordered[number]>]
      if (first.flight.idCiudadDestino !== second.flight.idCiudadOrigen) return { success: false, message: 'Los vuelos seleccionados no conectan entre sí.' }
      const [minimumRow, maximumRow] = await Promise.all([
        db.select({ value: parametroSistema.valor }).from(parametroSistema).where(eq(parametroSistema.clave, 'TIEMPO_MINIMO_ESCALA_MINUTOS')).limit(1),
        db.select({ value: parametroSistema.valor }).from(parametroSistema).where(eq(parametroSistema.clave, 'TIEMPO_MAXIMO_ESCALA_MINUTOS')).limit(1),
      ])
      const arrival = convertirHoraLocalAInstante(`${first.flight.fechaLlegada}T${first.flight.horaLlegada.slice(0, 5)}`, first.destinationZone)
      const departure = convertirHoraLocalAInstante(`${second.flight.fechaSalida}T${second.flight.horaSalida.slice(0, 5)}`, second.originZone)
      const wait = (departure.getTime() - arrival.getTime()) / 60_000
      const minimum = Number(minimumRow[0]?.value ?? 60)
      const maximum = Number(maximumRow[0]?.value ?? 360)
      if (wait < minimum || wait > maximum) return { success: false, message: `La escala debe durar entre ${minimum} y ${maximum} minutos.` }
    }
    if (intencion.promocionId) {
      const [promo] = await db.select({ promo: promocion, titulo: noticia.titulo }).from(promocion)
        .innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
        .where(and(eq(promocion.idPromocion, intencion.promocionId), eq(promocion.idVuelo, intencion.vueloId), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))).limit(1)
      if (!promo || !promo.titulo.startsWith(`Promoción [CLASE=${intencion.clase}]`)) return { success: false, message: 'La promoción seleccionada ya no está vigente.' }
    }
    const sesionVisitante = await obtenerOCrearSesionVisitante()
    if (usuario) await vincularSesionVisitante(usuario.id)
    const accion = intencion.accion ?? 'RESERVAR'
    await guardarIntencionReserva({ ...intencion, vueloIds: flightIds, accion }, sesionVisitante.id)
    return { success: true, redirectTo: `/${accion === 'COMPRAR' ? 'comprar' : 'reservar'}/${intencion.vueloId}` }
  } catch (error) {
    console.error('Error guardando intención de reserva', error)
    return { success: false, message: 'No pudimos conservar esa selección. Inténtalo de nuevo.' }
  }
}
