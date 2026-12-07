import Link from 'next/link'
import { notFound } from 'next/navigation'
import { and, eq, gt } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { PageShell, Panel } from '@/components/page-shell'
import { ReservationIntentButton } from '@/components/reservation-intent-button'
import { db } from '@/lib/db'
import { ciudad, noticia, promocion, rutaAerea, vuelo } from '@/lib/db/schema'
import { obtenerOcupacionVuelos } from '@/lib/reservas/disponibilidad'
import { convertirHoraLocalAInstante, cumpleAnticipacionMinima } from '@/lib/vuelos'
import { calcularPrecioPromocional } from '@/lib/promociones'

export const dynamic = 'force-dynamic'

export default async function DetalleVueloPage({ params }: { params: Promise<{ vueloId: string }> }) {
  const { vueloId: rawId } = await params
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id <= 0) notFound()
  const destination = alias(ciudad, 'detalle_vuelo_destino')
  const [row] = await db.select({ flight: vuelo, origin: ciudad.nombre, destination: destination.nombre, image: destination.imagenUrl, originZone: ciudad.zonaHoraria, destinationZone: destination.zonaHoraria })
    .from(vuelo).innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true))).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino)).where(eq(vuelo.idVuelo, id)).limit(1)
  if (!row || row.flight.estado !== 'PROGRAMADO') notFound()
  try { if (!cumpleAnticipacionMinima(convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.originZone))) notFound() } catch { notFound() }

  const [occupancy, promotions] = await Promise.all([
    obtenerOcupacionVuelos([id]),
    db.select({ promo: promocion, title: noticia.titulo, content: noticia.contenido }).from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(eq(promocion.idVuelo, id), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))),
  ])
  const booked = occupancy.get(id) ?? { PRIMERA: 0, ECONOMICA: 0 }
  const options = ([
    { className: 'PRIMERA_CLASE' as const, label: 'Primera clase', capacity: row.flight.capacidadPrimera, available: Math.max(0, row.flight.capacidadPrimera - booked.PRIMERA), base: Number(row.flight.costoPrimera) },
    { className: 'CLASE_ECONOMICA' as const, label: 'Clase económica', capacity: row.flight.capacidadEconomica, available: Math.max(0, row.flight.capacidadEconomica - booked.ECONOMICA), base: Number(row.flight.costoEconomica) },
  ]).map((option) => {
    const promo = promotions.find(({ title }) => title.startsWith(`Promoción [CLASE=${option.className}]`))
    return { ...option, promo: promo && promo.promo.cuposDisponibles > 0 ? promo : undefined }
  })

  return <PageShell titulo={`${row.origin} → ${row.destination}`} descripcion={`Información del vuelo ${row.flight.codigoVuelo}`} ancho="max-w-5xl" acciones={<Link href="/vuelos" className="text-sm text-primary underline">Volver a buscar vuelos</Link>}>
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Panel className="space-y-5">
        {row.image ? <img src={row.image} alt={`Destino: ${row.destination}`} className="max-h-80 w-full rounded-lg object-cover" /> : <div className="grid h-52 place-items-center rounded-lg bg-muted text-6xl font-semibold text-muted-foreground">{row.destination.slice(0, 1)}</div>}
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-secondary px-3 py-1 text-sm">Vuelo {row.flight.codigoVuelo}</span><span className="rounded-full bg-secondary px-3 py-1 text-sm">{row.flight.tipo}</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-800">Programado</span></div>
        <FlightTimeZones salidaFecha={row.flight.fechaSalida} salidaHora={row.flight.horaSalida} llegadaFecha={row.flight.fechaLlegada} llegadaHora={row.flight.horaLlegada} duracionMinutos={row.flight.duracionMinutos} zonaOrigen={row.originZone} zonaDestino={row.destinationZone} />
        <p className="text-sm text-muted-foreground">Las horas se muestran en las zonas horarias locales de cada ciudad.</p>
      </Panel>
      <Panel className="space-y-4">
        <div><h2 className="font-heading text-xl font-semibold">Tarifas y disponibilidad</h2><p className="mt-1 text-sm text-muted-foreground">Selecciona la clase para iniciar tu reserva.</p></div>
        {options.map((option) => <div key={option.className} className="space-y-3 rounded-lg border p-4">
          <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{option.label}</h3><p className="text-sm text-muted-foreground">{option.available} de {option.capacity} cupos disponibles</p></div>{option.promo && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800">Promoción</span>}</div>
          <div><p className="text-xs text-muted-foreground">Precio por viajero</p>{option.promo && <p className="text-sm text-muted-foreground line-through">COP {option.base.toLocaleString('es-CO')}</p>}<p className="text-xl font-bold">COP {(option.promo ? calcularPrecioPromocional(option.base, Number(option.promo.promo.valorPromocional), option.promo.title) : option.base).toLocaleString('es-CO')}</p></div>
          {option.promo && <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-900"><p className="font-medium">{option.promo.title.replace(/^Promoción \[CLASE=[^\]]+\]\s*/, '')}</p><p className="mt-1">{option.promo.content}</p><p className="mt-1 text-xs">{option.promo.promo.cuposDisponibles} cupos promocionales · vence {option.promo.promo.fechaExpiracion.toLocaleDateString('es-CO')}</p></div>}
          {option.available > 0 ? <ReservationIntentButton vueloId={id} clase={option.className} promocionId={option.promo?.promo.idPromocion ?? null} label="Reservar este vuelo" /> : <p className="text-sm text-muted-foreground">No hay cupos disponibles en esta clase.</p>}
        </div>)}
      </Panel>
    </div>
  </PageShell>
}
