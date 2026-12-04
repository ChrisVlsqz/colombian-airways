import Link from 'next/link'
import { notFound } from 'next/navigation'
import { and, eq, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { PageShell, Panel } from '@/components/page-shell'
import { ReservationIntentButton } from '@/components/reservation-intent-button'
import { db } from '@/lib/db'
import { ciudad, parametroSistema, rutaAerea, vuelo } from '@/lib/db/schema'
import { obtenerOcupacionVuelos } from '@/lib/reservas/disponibilidad'
import { convertirHoraLocalAInstante, cumpleAnticipacionMinima } from '@/lib/vuelos'

export const dynamic = 'force-dynamic'

export default async function ItinerarioPage({ params }: { params: Promise<{ segmentos: string }> }) {
  const { segmentos } = await params
  const ids = segmentos.split('-').map(Number)
  if (ids.length !== 2 || ids.some((id) => !Number.isSafeInteger(id) || id <= 0) || new Set(ids).size !== ids.length) notFound()
  const origin = alias(ciudad, 'detalle_itinerario_origen')
  const destination = alias(ciudad, 'detalle_itinerario_destino')
  const rows = await db.select({ flight: vuelo, origin: origin.nombre, destination: destination.nombre, originId: origin.idCiudad, destinationId: destination.idCiudad, originZone: origin.zonaHoraria, destinationZone: destination.zonaHoraria })
    .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
    .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(inArray(vuelo.idVuelo, ids), eq(vuelo.estado, 'PROGRAMADO')))
  const flights = ids.map((id) => rows.find((row) => row.flight.idVuelo === id))
  if (flights.some((flight) => !flight)) notFound()
  const [first, second] = flights as NonNullable<typeof flights[number]>[]
  if (first.destinationId !== second.originId) notFound()
  const arrival = convertirHoraLocalAInstante(`${first.flight.fechaLlegada}T${first.flight.horaLlegada.slice(0, 5)}`, first.destinationZone)
  const departure = convertirHoraLocalAInstante(`${second.flight.fechaSalida}T${second.flight.horaSalida.slice(0, 5)}`, second.originZone)
  const waitMinutes = (departure.getTime() - arrival.getTime()) / 60_000
  const settings = await db.select({ key: parametroSistema.clave, value: parametroSistema.valor }).from(parametroSistema)
    .where(inArray(parametroSistema.clave, ['TIEMPO_MINIMO_ESCALA_MINUTOS', 'TIEMPO_MAXIMO_ESCALA_MINUTOS']))
  const setting = new Map(settings.map((row) => [row.key, Number(row.value)]))
  const minimum = setting.get('TIEMPO_MINIMO_ESCALA_MINUTOS') || 60
  const maximum = setting.get('TIEMPO_MAXIMO_ESCALA_MINUTOS') || 360
  if (waitMinutes < minimum || waitMinutes > maximum || flights.some((flight) => !cumpleAnticipacionMinima(convertirHoraLocalAInstante(`${flight!.flight.fechaSalida}T${flight!.flight.horaSalida.slice(0, 5)}`, flight!.originZone)))) notFound()

  const occupancy = await obtenerOcupacionVuelos(ids)
  const classes = ([
    { code: 'ECONOMICA' as const, label: 'Económica', fare: first.flight.costoEconomica, capacity: 'capacidadEconomica' as const, occupied: 'ECONOMICA' as const },
    { code: 'PRIMERA' as const, label: 'Primera clase', fare: first.flight.costoPrimera, capacity: 'capacidadPrimera' as const, occupied: 'PRIMERA' as const },
  ]).map((item) => {
    const fares = flights.map((flight) => Number(item.code === 'ECONOMICA' ? flight!.flight.costoEconomica : flight!.flight.costoPrimera))
    const seats = flights.map((flight) => {
      const booked = occupancy.get(flight!.flight.idVuelo) ?? { PRIMERA: 0, ECONOMICA: 0 }
      return Math.max(0, flight!.flight[item.capacity] - booked[item.occupied])
    })
    return { ...item, totalFare: fares.reduce((sum, fare) => sum + fare, 0), seats: Math.min(...seats) }
  })

  return <PageShell titulo={`${first.origin} → ${second.destination}`} descripcion={`Itinerario con escala en ${first.destination}`} ancho="max-w-5xl" acciones={<Link href="/vuelos" className="text-sm text-primary underline">Volver a buscar</Link>}>
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-4">{flights.map((row, index) => <Panel key={row!.flight.idVuelo} className="space-y-4">
        <div className="flex items-center justify-between gap-2"><h2 className="font-heading text-lg font-semibold">Tramo {index + 1}: {row!.origin} → {row!.destination}</h2><span className="text-sm text-muted-foreground">{row!.flight.codigoVuelo}</span></div>
        <FlightTimeZones salidaFecha={row!.flight.fechaSalida} salidaHora={row!.flight.horaSalida} llegadaFecha={row!.flight.fechaLlegada} llegadaHora={row!.flight.horaLlegada} duracionMinutos={row!.flight.duracionMinutos} zonaOrigen={row!.originZone} zonaDestino={row!.destinationZone} />
        {index === 0 && <p className="rounded-md bg-secondary p-3 text-sm">Escala en {row!.destination}: {Math.floor(waitMinutes / 60)} h {Math.round(waitMinutes % 60)} min. Conexión permitida: {minimum}–{maximum} min.</p>}
      </Panel>)}</div>
      <Panel className="h-fit space-y-4">
        <div><h2 className="font-heading text-xl font-semibold">Tarifa del itinerario</h2><p className="mt-1 text-sm text-muted-foreground">El precio incluye ambos segmentos.</p></div>
        {classes.map((item) => <div key={item.code} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="font-semibold">{item.label}</p><p className="text-sm text-muted-foreground">{item.seats} cupos disponibles en todos los tramos</p><p className="mt-1 text-lg font-bold">COP {item.totalFare.toLocaleString('es-CO')}</p></div>
          {item.seats > 0 ? <ReservationIntentButton vueloId={ids[0]} vueloIds={ids} clase={item.code === 'ECONOMICA' ? 'CLASE_ECONOMICA' : 'PRIMERA_CLASE'} promocionId={null} label="Reservar itinerario" /> : <span className="text-sm text-muted-foreground">Sin cupos</span>}
        </div>)}
      </Panel>
    </div>
  </PageShell>
}
