import { and, eq, gt } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { FormattedTimestamp } from '@/components/formatted-flight-time'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { db } from '@/lib/db'
import { ciudad, noticia, promocion, vuelo } from '@/lib/db/schema'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'
import { requerirUsuario } from '@/lib/session'
import { obtenerIntencionReserva } from '@/lib/visitor-session'
import Link from 'next/link'

export const metadata = { title: 'Continuar reserva' }

export default async function ContinuarReservaPage() {
  await requerirUsuario(['cliente'])
  const intent = await obtenerIntencionReserva()
  if (!intent) redirect('/vuelos')
  const destino = alias(ciudad, 'intencion_destino')
  const [row] = await db.select({ flight: vuelo, origin: ciudad.nombre, destination: destino.nombre, zoneOrigin: ciudad.zonaHoraria, zoneDestination: destino.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(eq(vuelo.idVuelo, intent.vueloId), eq(vuelo.estado, 'PROGRAMADO'))).limit(1)
  if (!row) redirect('/vuelos')
  try {
    if (convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zoneOrigin) <= new Date()) redirect('/vuelos')
    } catch { redirect('/vuelos') }
  let precio = Number(intent.clase === 'PRIMERA_CLASE' ? row.flight.costoPrimera : row.flight.costoEconomica)
  let vigencia: Date | null = null
  if (intent.promocionId) {
    const [promo] = await db.select({ promo: promocion, title: noticia.titulo }).from(promocion)
      .innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(eq(promocion.idPromocion, intent.promocionId), eq(promocion.idVuelo, row.flight.idVuelo), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))).limit(1)
    if (!promo || !promo.title.startsWith(`Promoción [CLASE=${intent.clase}]`)) redirect('/vuelos')
    precio = Number(promo.promo.valorPromocional)
    vigencia = promo.promo.fechaExpiracion
  }
  return <PageShell titulo="Tu selección de vuelo" descripcion="Recuperamos la selección que hiciste antes de iniciar sesión." ancho="max-w-2xl">
    <Panel className="space-y-4"><div><p className="font-semibold">{row.flight.codigoVuelo} · {row.origin} → {row.destination}</p><FlightTimeZones salidaFecha={row.flight.fechaSalida} salidaHora={row.flight.horaSalida} llegadaFecha={row.flight.fechaLlegada} llegadaHora={row.flight.horaLlegada} duracionMinutos={row.flight.duracionMinutos} zonaOrigen={row.zoneOrigin} zonaDestino={row.zoneDestination}/></div><p>Clase: {intent.clase === 'PRIMERA_CLASE' ? 'Primera clase' : 'Clase económica'}</p>{vigencia && <p>Promoción válida hasta <FormattedTimestamp value={vigencia.toISOString()}/></p>}<p className="text-xl font-bold">Tarifa seleccionada: COP {precio.toLocaleString('es-CO')}</p><p className="rounded-md bg-amber-50 p-3 text-sm text-amber-950">La selección quedó restaurada. El siguiente paso de reserva aún requiere los módulos de carrito, tiquetes y reservas, que no existen en la base de datos conectada.</p><div className="flex gap-3"><Link className={cn(buttonVariants())} href="/vuelos">Volver a vuelos</Link><Link className={cn(buttonVariants({ variant: 'outline' }))} href="/noticias/promociones">Promociones</Link></div></Panel>
  </PageShell>
}
