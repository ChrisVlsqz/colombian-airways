import { and, eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { alias } from 'drizzle-orm/pg-core'
import { disponibilidadParaPromocion } from '@/app/actions/vuelos'
import { CancelarPromocionForm, PromocionForm } from '@/components/vuelos-admin-forms'
import { PageShell, Panel } from '@/components/page-shell'
import { db } from '@/lib/db'
import { ciudad, noticia, promocion, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { convertirHoraLocalAInstante, convertirInstanteAHoraLocal } from '@/lib/vuelos'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { calcularPrecioPromocional, usaDescuentoPromocional } from '@/lib/promociones'

export const metadata = { title: 'Gestionar promoción del vuelo' }

export default async function GestionarPromocionPage({ params }: { params: Promise<{ id: string }> }) {
  await requerirUsuario(['administrador'])
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const destination = alias(ciudad, 'promotion_destination')
  const [row] = await db.select({ flight: vuelo, origin: ciudad.nombre, destination: destination.nombre, zone: ciudad.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(eq(vuelo.idVuelo, id)).limit(1)
  if (!row) notFound()

  const [activePromo] = await db.select({ promo: promocion })
    .from(promocion).where(and(eq(promocion.idVuelo, id), eq(promocion.activa, true))).limit(1)
  const [promoNews] = activePromo
    ? await db.select({ title: noticia.titulo, content: noticia.contenido }).from(noticia).where(eq(noticia.idPromocion, activePromo.promo.idPromocion)).limit(1)
    : [undefined]

  const maxVigencia = convertirInstanteAHoraLocal(
    convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zone),
    'America/Bogota',
  )
  const vueloPuedePromocionarse = row.flight.estado === 'PROGRAMADO'
    && convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zone) > new Date()
  const clases = activePromo || !vueloPuedePromocionarse ? [] : await disponibilidadParaPromocion(id)

  return <PageShell titulo="Gestionar promoción" descripcion={`${row.flight.codigoVuelo} · ${row.origin} → ${row.destination}`} ancho="max-w-3xl">
    <Link href="/admin/vuelos" className={cn(buttonVariants({ variant: 'outline' }), 'mb-5')}>Volver a gestión de vuelos</Link>
    {activePromo ? <Panel className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-semibold">Promoción activa</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${activePromo.promo.fechaExpiracion <= new Date() || activePromo.promo.cuposDisponibles === 0 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>
          {activePromo.promo.fechaExpiracion <= new Date() ? 'Vencida · pendiente de desactivar' : activePromo.promo.cuposDisponibles === 0 ? 'Sin cupos · pendiente de desactivar' : 'Publicada'}
        </span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt className="text-sm text-muted-foreground">Clase</dt><dd className="font-medium">{promoNews?.title.includes('CLASE=PRIMERA_CLASE') ? 'Primera clase' : 'Clase económica'}</dd></div>
        <div><dt className="text-sm text-muted-foreground">{usaDescuentoPromocional(promoNews?.title ?? '') ? 'Descuento por tiquete' : 'Tarifa promocional anterior'}</dt><dd className="font-medium">COP {Number(activePromo.promo.valorPromocional).toLocaleString('es-CO')}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Precio final actual</dt><dd className="font-medium">COP {calcularPrecioPromocional(Number(promoNews?.title.includes('CLASE=PRIMERA_CLASE') ? row.flight.costoPrimera : row.flight.costoEconomica), Number(activePromo.promo.valorPromocional), promoNews?.title ?? '').toLocaleString('es-CO')}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Salida</dt><dd className="font-medium">{row.flight.fechaSalida} · {row.flight.horaSalida.slice(0,5)}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Cupos restantes de promoción</dt><dd className="font-medium">{activePromo.promo.cuposDisponibles} de {activePromo.promo.cuposCubiertos}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Vigente hasta</dt><dd className="font-medium">{new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }).format(activePromo.promo.fechaExpiracion)} (hora de Bogotá)</dd></div>
      </dl>
      {promoNews?.content && <p className="rounded-lg bg-muted/50 p-3 text-sm">{promoNews.content}</p>}
      <p className="text-sm text-muted-foreground">Al desactivarla, los cupos que queden libres regresan a la tarifa base. Los tiquetes emitidos conservan el valor pagado.</p>
      <CancelarPromocionForm idVuelo={id} idPromocion={activePromo.promo.idPromocion} />
    </Panel> : vueloPuedePromocionarse ? <Panel>
      <h2 className="mb-2 font-heading text-xl font-semibold">Publicar promoción</h2>
      <p className="text-sm text-muted-foreground">Solo se permite una promoción activa por vuelo. Las tarifas se aplicarán a los cupos libres seleccionados.</p>
      {clases.every((clase) => clase.disponibles === 0)
        ? <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">No hay cupos libres para publicar una promoción en este vuelo.</p>
        : <PromocionForm idVuelo={id} preciosBase={{ CLASE_ECONOMICA: String(row.flight.costoEconomica), PRIMERA_CLASE: String(row.flight.costoPrimera) }} clases={clases.filter((clase) => clase.disponibles > 0)} maxVigencia={maxVigencia} fechaSalida={row.flight.fechaSalida} horaSalida={row.flight.horaSalida} />}
    </Panel> : <Panel><p className="text-sm text-muted-foreground">Solo se pueden publicar promociones para vuelos programados cuya salida aún no haya ocurrido.</p></Panel>}
  </PageShell>
}
