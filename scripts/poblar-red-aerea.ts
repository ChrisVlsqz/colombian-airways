import dotenv from 'dotenv'
import { Client } from 'pg'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { convertirHoraLocalAInstante, convertirInstanteAHoraLocal, fechaHoyEnBogota } from '../lib/vuelos'
import { generarRutasPermitidas, type CiudadRed, type RutaPermitida } from '../lib/vuelos/red-aerea'

dotenv.config({ path: resolve(process.cwd(), '.env.local'), quiet: true })
dotenv.config({ quiet: true })

const ejecutar = process.argv.includes('--ejecutar')
const diasArg = process.argv.find((arg) => arg.startsWith('--dias='))?.split('=')[1]
const dias = diasArg ? Number(diasArg) : 30
const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('Falta DATABASE_URL en .env.local o el entorno.')
if (!Number.isSafeInteger(dias) || dias < 1 || dias > 90) throw new Error('El rango --dias debe estar entre 1 y 90.')

type City = CiudadRed & { zona: string; destinoInternacional: boolean }
type FlightInsert = {
  codigo: string; rutaId: number; origen: City; destino: City; tipo: 'NACIONAL' | 'INTERNACIONAL'
  fecha: string; hora: string; llegada: string; duracion: number; economia: number; primera: number
  capacidadEconomica: number; capacidadPrimera: number
}

const IATA: Record<string, string> = {
  'Bogotá': 'BOG', Medellín: 'MDE', Arauca: 'AUC', Barranquilla: 'BAQ', Cartagena: 'CTG', Tunja: 'TUA', Manizales: 'MZL',
  Florencia: 'FLA', Yopal: 'EYP', Popayán: 'PPN', Valledupar: 'VUP', Quibdó: 'UIB', Montería: 'MTR', 'San José del Guaviare': 'SJE',
  'San Andrés': 'ADZ', 'San Andres': 'ADZ', Neiva: 'NVA', Riohacha: 'RCH', 'Santa Marta': 'SMR', Villavicencio: 'VVC', Pasto: 'PSO',
  Cúcuta: 'CUC', Mocoa: 'MOI', Armenia: 'AXM', Pereira: 'PEI', Bucaramanga: 'BGA', Sincelejo: 'CZU', Ibagué: 'IBE', Cali: 'CLO',
  Mitú: 'MVP', 'Puerto Carreño': 'PCR', Madrid: 'MAD', Londres: 'LHR', 'New York': 'JFK', 'Buenos Aires': 'EZE', Miami: 'MIA', Inírida: 'PDA',
}

function siguienteDia(fecha: string, offset: number) {
  const date = new Date(`${fecha}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

function horaRuta(route: RutaPermitida, origin: City, destination: City, frecuenciaIndice: number) {
  if (route.tipo === 'NACIONAL') {
    if (origin.nombre === 'Bogotá' && route.frecuenciaMinimaDiaria === 2) return ['07:00', '14:00'][frecuenciaIndice % 2]
    if (destination.nombre === 'Bogotá' && route.frecuenciaMinimaDiaria === 2) return ['05:00', '12:00'][frecuenciaIndice % 2]
    if (origin.nombre === 'Bogotá') return ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'][frecuenciaIndice % 6]
    if (destination.nombre === 'Bogotá') return ['04:00', '07:00', '10:00', '13:00', '16:00', '19:00'][frecuenciaIndice % 6]
    return ['06:00', '13:00', '20:00'][frecuenciaIndice % 3]
  }
  if (origin.categoria === 'HUB_NACIONAL') return Array.from({ length: 10 }, (_, index) => `${String(3 + index * 2).padStart(2, '0')}:00`)[frecuenciaIndice % 10]
  if (origin.categoria === 'HUB_INTERNACIONAL') return ['04:00', '09:00', '14:00', '19:00'][frecuenciaIndice % 4]
  return Array.from({ length: route.frecuenciaMinimaDiaria }, (_, index) => `${String(4 + Math.floor(index * 20 / route.frecuenciaMinimaDiaria)).padStart(2, '0')}:00`)[frecuenciaIndice % route.frecuenciaMinimaDiaria]
}

function crearVuelos(cities: City[], routes: (RutaPermitida & { id: number })[], cantidadDias: number): FlightInsert[] {
  const byId = new Map(cities.map((city) => [city.id, city]))
  const primerDia = siguienteDia(fechaHoyEnBogota(), 1)
  const flights: FlightInsert[] = []
  for (let day = 0; day < cantidadDias; day++) for (const route of routes) {
    const origin = byId.get(route.origenId)!
    const destination = byId.get(route.destinoId)!
    const date = siguienteDia(primerDia, day)
    for (let index = 0; index < route.frecuenciaMinimaDiaria; index++) {
      const time = horaRuta(route, origin, destination, index)
      const international = route.tipo === 'INTERNACIONAL'
      const duration = international ? 300 + ((route.id * 37 + index * 29) % 360) : 55 + ((route.id * 13 + index * 17) % 40)
      const departure = convertirHoraLocalAInstante(`${date}T${time}`, origin.zona)
      const arrival = convertirInstanteAHoraLocal(new Date(departure.getTime() + duration * 60_000), destination.zona)
      const routeCode = String(route.id).padStart(3, '0')
      const flightCode = `R${date.replaceAll('-', '')}-${routeCode}-${String(index + 1).padStart(2, '0')}`
      const economy = international ? 950_000 + ((route.id * 29 + index * 31) % 9) * 135_000 : 150_000 + ((route.id * 41 + index * 23) % 12) * 28_000
      flights.push({
        codigo: flightCode, rutaId: route.id, origen: origin, destino: destination, tipo: route.tipo,
        fecha: date, hora: `${time}:00`, llegada: `${arrival.slice(0, 10)}T${arrival.slice(11)}:00`, duracion: duration,
        economia: economy, primera: Math.round(economy * (international ? 2.1 : 1.8)),
        capacidadEconomica: international ? 200 : 125, capacidadPrimera: international ? 50 : 25,
      })
    }
  }
  return flights
}

async function poblarCiudades(client: Client) {
  const catalog = await readFile(resolve(process.cwd(), 'supabase', 'seed.sql'), 'utf8')
  await client.query(catalog)
}

async function insertarLotes(client: Client, flights: FlightInsert[]) {
  const chunkSize = 400
  let insertedCount = 0
  for (let offset = 0; offset < flights.length; offset += chunkSize) {
    const batch = flights.slice(offset, offset + chunkSize)
    const parameters: unknown[] = []
    const rows = batch.map((flight, i) => {
      const at = i * 14
      parameters.push(flight.codigo, flight.rutaId, flight.origen.id, flight.destino.id, flight.fecha, flight.hora,
        flight.llegada.slice(0, 10), `${flight.llegada.slice(11, 16)}:00`, flight.duracion, flight.economia.toFixed(2),
        flight.primera.toFixed(2), flight.tipo, flight.capacidadPrimera, flight.capacidadEconomica)
      return `($${at + 1},$${at + 2},$${at + 3},$${at + 4},$${at + 5},$${at + 6},$${at + 7},$${at + 8},$${at + 9},$${at + 10},$${at + 10},$${at + 11},$${at + 12},$${at + 13},$${at + 14},'PROGRAMADO')`
    })
    const result = await client.query(`
      INSERT INTO public.vuelo (
        codigo_vuelo, ruta_id, origen_id, destino_id, fecha_salida, hora_salida,
        fecha_llegada, hora_llegada, tiempo_vuelo_minutos, costo_persona,
        costo_economica, costo_primera, tipo_vuelo, capacidad_primera,
        capacidad_economica, estado
      ) VALUES ${rows.join(',')}
      ON CONFLICT (codigo_vuelo) DO NOTHING
    `, parameters)
    insertedCount += result.rowCount ?? 0
  }
  return insertedCount
}

async function main() {
  const client = new Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } })
  try {
    await client.connect()
    await client.query('BEGIN')
    await poblarCiudades(client)
    const cityRows = await client.query<{
      id: number; nombre: string; pais: string; zona: string; categoria: City['categoria']; destinoInternacional: boolean
    }>(`SELECT id, nombre, pais, zona_horaria_iana AS zona, categoria_conectividad AS categoria, es_destino_internacional AS "destinoInternacional" FROM public.ciudad ORDER BY id`)
    const cities: City[] = cityRows.rows
    const routes = generarRutasPermitidas(cities)
    if (!routes.length) throw new Error('No se encontraron rutas permitidas en el catálogo de ciudades.')
    const idByCityName = new Map(cities.map((city) => [city.nombre, city.id]))
    const requiredRoute = (origin: string, destination: string, minimum: number) => {
      const route = routes.find((item) => item.origenId === idByCityName.get(origin) && item.destinoId === idByCityName.get(destination))
      if (!route || route.frecuenciaMinimaDiaria < minimum) throw new Error(`La red no cumple la ruta requerida ${origin} → ${destination} (mínimo ${minimum}/día).`)
    }
    requiredRoute('Yopal', 'Bogotá', 2)
    requiredRoute('Bogotá', 'Yopal', 2)
    requiredRoute('Bogotá', 'Cartagena', 6)
    requiredRoute('Cartagena', 'Santa Marta', 3)
    if (!routes.some((route) => route.origenId === idByCityName.get('Yopal') && route.destinoId === idByCityName.get('Sincelejo'))) throw new Error('Debe existir ruta directa Yopal → Sincelejo.')
    if (routes.some((route) => route.tipo === 'INTERNACIONAL' && cities.find((city) => city.id === route.origenId)?.pais === 'Colombia' && !['Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena'].includes(cities.find((city) => city.id === route.origenId)?.nombre ?? ''))) throw new Error('Se detectó una ruta internacional desde una ciudad no autorizada.')

    for (const city of cities) {
      const code = IATA[city.nombre] ?? `Q${String(city.id).padStart(2, '0')}`
      await client.query(`
        WITH aeropuerto_existente AS (
          SELECT id FROM public.aeropuerto WHERE ciudad_id = $1 AND principal = true LIMIT 1
        ), actualizado AS (
          UPDATE public.aeropuerto SET codigo = $2, nombre = $3, zona_horaria_iana = $4, principal = true, activo = true
          WHERE id = (SELECT id FROM aeropuerto_existente)
          RETURNING id
        )
        INSERT INTO public.aeropuerto (ciudad_id, codigo, nombre, zona_horaria_iana, principal, activo)
        SELECT $1, $2, $3, $4, true, true
        WHERE NOT EXISTS (SELECT 1 FROM actualizado)
      `, [city.id, code, `Aeropuerto principal de ${city.nombre}`, city.zona])
    }

    for (const route of routes) {
      await client.query(`
        INSERT INTO public.ruta_aerea (origen_id, destino_id, tipo, frecuencia_diaria_minima, activa)
        VALUES ($1,$2,$3,$4,true)
        ON CONFLICT (origen_id, destino_id) DO UPDATE SET
          tipo = EXCLUDED.tipo, frecuencia_diaria_minima = EXCLUDED.frecuencia_diaria_minima, activa = true
      `, [route.origenId, route.destinoId, route.tipo, route.frecuenciaMinimaDiaria])
    }
    await client.query(`
      UPDATE public.ruta_aerea route SET activa = false
      WHERE route.activa AND NOT EXISTS (
        SELECT 1 FROM unnest($1::integer[], $2::integer[], $3::text[]) AS permitted(origen_id, destino_id, tipo)
        WHERE permitted.origen_id = route.origen_id AND permitted.destino_id = route.destino_id
          AND permitted.tipo = route.tipo
      )
    `, [routes.map((route) => route.origenId), routes.map((route) => route.destinoId), routes.map((route) => route.tipo)])

    const routeRows = await client.query<{ id: number; origen_id: number; destino_id: number; tipo: 'NACIONAL' | 'INTERNACIONAL'; frecuencia_diaria_minima: number }>(`
      SELECT id, origen_id, destino_id, tipo, frecuencia_diaria_minima
      FROM public.ruta_aerea WHERE activa = true ORDER BY id
    `)
    await client.query(`
      UPDATE public.vuelo flight SET ruta_id = route.id
      FROM public.ruta_aerea route
      WHERE route.activa AND route.origen_id = flight.origen_id AND route.destino_id = flight.destino_id
        AND route.tipo = flight.tipo_vuelo AND flight.ruta_id IS DISTINCT FROM route.id
    `)
    await client.query(`
      UPDATE public.vuelo flight SET estado = 'CANCELADO'
      WHERE flight.estado = 'PROGRAMADO' AND flight.ruta_id IS NULL
        AND NOT EXISTS (SELECT 1 FROM public.tiquete ticket WHERE ticket.vuelo_id = flight.id AND ticket.estado = 'ACTIVO')
    `)

    const idByRoute = new Map(routeRows.rows.map((route) => [`${route.origen_id}:${route.destino_id}:${route.tipo}`, route]))
    const routesWithIds = routes.map((route) => {
      const dbRoute = idByRoute.get(`${route.origenId}:${route.destinoId}:${route.tipo}`)
      if (!dbRoute) throw new Error(`Falta la ruta ${route.origenId} → ${route.destinoId} tras insertarla.`)
      return { ...route, id: dbRoute.id }
    })
    const flights = crearVuelos(cities, routesWithIds, dias)
    if (!ejecutar) {
      await client.query('ROLLBACK')
      console.log(JSON.stringify({
        modo: 'SOLO REPORTE', ciudades: cities.length, aeropuertos: cities.length,
        rutasPermitidas: routes.length, vuelosPlanificados: flights.length,
        vuelosDiarios: routes.reduce((total, route) => total + route.frecuenciaMinimaDiaria, 0),
        vuelosDiariosSecundarios: routes.filter((route) => route.tipo === 'NACIONAL' && (cities.find((city) => city.id === route.origenId)?.categoria === 'SECUNDARIA' && cities.find((city) => city.id === route.destinoId)?.nombre === 'Bogotá' || cities.find((city) => city.id === route.destinoId)?.categoria === 'SECUNDARIA' && cities.find((city) => city.id === route.origenId)?.nombre === 'Bogotá')).reduce((total, route) => total + route.frecuenciaMinimaDiaria, 0),
        rangoFechas: { desde: flights[0]?.fecha, hasta: flights.at(-1)?.fecha },
        ciudadesSecundariasIncluyen: cities.filter((city) => city.categoria === 'SECUNDARIA').map((city) => city.nombre),
        conexiones: { hubPrimario: 'Bogotá', hubInternacionalSecundario: 'Medellín', minimoMinutos: 60, maximoMinutos: 360 },
        tablasModificadasAlEjecutar: ['ciudad', 'aeropuerto', 'ruta_aerea', 'vuelo'],
        fueraDeAlcance: ['usuarios', 'reservas', 'tiquetes', 'pagos', 'movimientos financieros'],
        muestraRutas: routes.slice(0, 12), instruccion: 'Tras revisar el alcance, ejecuta con --ejecutar.',
      }, null, 2))
      return
    }

    const insertedFlights = await insertarLotes(client, flights)
    const counts = await client.query<{ missing: number }>(`
      WITH expected AS (
        SELECT route.id, day::date AS flight_date, route.frecuencia_diaria_minima
        FROM public.ruta_aerea route
        CROSS JOIN generate_series($1::date, $2::date, interval '1 day') day
        WHERE route.activa
      ), actual AS (
        SELECT ruta_id, fecha_salida, count(*)::integer AS cantidad
        FROM public.vuelo WHERE ruta_id IS NOT NULL AND fecha_salida BETWEEN $1::date AND $2::date
        GROUP BY ruta_id, fecha_salida
      )
      SELECT count(*)::integer AS missing FROM expected e
      LEFT JOIN actual a ON a.ruta_id = e.id AND a.fecha_salida = e.flight_date
      WHERE COALESCE(a.cantidad, 0) < e.frecuencia_diaria_minima
    `, [flights[0].fecha, flights.at(-1)!.fecha])
    if (Number(counts.rows[0]?.missing ?? 0) > 0) throw new Error(`La validación de frecuencias detectó ${counts.rows[0].missing} rutas/días incompletos.`)
    const invalidScheduled = await client.query<{ count: number }>(`SELECT count(*)::integer AS count FROM public.vuelo WHERE estado = 'PROGRAMADO' AND ruta_id IS NULL`)
    await client.query('COMMIT')
    console.log(JSON.stringify({
        modo: 'POBLADO', ciudades: cities.length, aeropuertos: cities.length, rutas: routes.length,
      vuelosInsertados: insertedFlights, vuelosDiarios: routes.reduce((total, route) => total + route.frecuenciaMinimaDiaria, 0),
      dias: { desde: flights[0].fecha, hasta: flights.at(-1)!.fecha },
      rutasDiasConFrecuenciaIncumplida: counts.rows[0]?.missing ?? 0,
      vuelosProgramadosLegadosSinRutaConReservasActivas: invalidScheduled.rows[0]?.count ?? 0,
      tablasEscritas: ['ciudad', 'aeropuerto', 'ruta_aerea', 'vuelo'],
      sinCambios: ['usuarios', 'reservas', 'tiquetes', 'pagos', 'movimientos financieros'],
    }, null, 2))
  } catch (error) {
    try { await client.query('ROLLBACK') } catch { /* Puede no haberse abierto una transacción. */ }
    throw error
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
