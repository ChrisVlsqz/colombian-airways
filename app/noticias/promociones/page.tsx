import Link from 'next/link'
import { and, desc, eq, gt, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { ciudad, noticia, promocion, suscripcionNoticias, vuelo } from '@/lib/db/schema'
import { obtenerUsuarioActual } from '@/lib/session'
import { PageShell, Panel } from '@/components/page-shell'
import { SuscripcionControl } from '@/components/suscripcion-control'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { FormattedTimestamp } from '@/components/formatted-flight-time'
import { ReservationIntentButton } from '@/components/reservation-intent-button'
import { ANTICIPACION_MINIMA_COMPRA_MS } from '@/lib/vuelos'
import { calcularDescuentoPromocional, calcularPrecioPromocional, usaDescuentoPromocional } from '@/lib/promociones'

export const metadata = { title: 'Promociones vigentes' }

export default async function PromocionesPage() {
  const usuario = await obtenerUsuarioActual()
  if (usuario?.rol === 'administrador' && usuario.debeCambiarContrasena) redirect('/perfil?cambiar-contrasena=1')
  let activa = false
  if (usuario?.rol === 'cliente') {
    const [sub] = await db.select({ activa: suscripcionNoticias.activa }).from(suscripcionNoticias).where(eq(suscripcionNoticias.userId, usuario.id)).limit(1)
    activa = sub?.activa ?? false
  }
  const destino = alias(ciudad, 'promo_destino')
  const catalogo = usuario?.rol === 'cliente' && activa ? await db.select({ promo: promocion, titulo: noticia.titulo, flight: vuelo, origen: ciudad.nombre, destino: destino.nombre, imagenDestino: destino.imagenUrl, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destino.zonaHoraria })
    .from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
    .innerJoin(vuelo, eq(vuelo.idVuelo, promocion.idVuelo)).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(eq(promocion.activa, true), eq(noticia.activa, true), eq(vuelo.estado, 'PROGRAMADO'), gt(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`, new Date(Date.now() + ANTICIPACION_MINIMA_COMPRA_MS)), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0)))
    .orderBy(desc(promocion.createdAt)).limit(100) : []
  return <PageShell titulo="Promociones vigentes" descripcion="Tarifas especiales disponibles para clientes suscritos." ancho="max-w-6xl">
    {usuario?.rol !== 'cliente' ? <Panel className="space-y-3"><p>El catálogo de promociones está disponible para clientes registrados y suscritos al boletín.</p><div className="flex gap-3"><Link className="text-primary underline" href="/iniciar-sesion">Iniciar sesión</Link><Link className="text-primary underline" href="/registro">Crear cuenta</Link></div></Panel>
      : !activa ? <Panel className="space-y-3"><p>Suscríbete al boletín para consultar y aprovechar las promociones vigentes.</p><SuscripcionControl activa={false}/></Panel>
      : <><Panel className="flex flex-wrap items-center justify-between gap-3"><p>Estás suscrito al boletín y puedes consultar estas tarifas. <Link href="/configuracion/preferencias" className="text-primary underline">Configurar preferencias</Link></p><Link href="/noticias" className="text-primary underline">Volver a noticias</Link></Panel>
        <div className="mt-5 grid gap-4 md:grid-cols-2">{catalogo.length ? catalogo.map(({ promo, titulo, flight, origen, destino: nombreDestino, imagenDestino, zonaOrigen, zonaDestino }) => {
          const match = /^Promoción \[CLASE=(PRIMERA_CLASE|CLASE_ECONOMICA)\]/.exec(titulo)
          if (!match) return null
          const clase = match[1] as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'
          const base = Number(clase === 'PRIMERA_CLASE' ? flight.costoPrimera : flight.costoEconomica)
          const price = calcularPrecioPromocional(base, Number(promo.valorPromocional), titulo)
          const discount = calcularDescuentoPromocional(base, Number(promo.valorPromocional), titulo)
          return <Panel key={promo.idPromocion} className="space-y-3">{imagenDestino && <img src={imagenDestino} alt={`Destino ${nombreDestino}`} className="h-auto max-h-72 w-full object-contain"/>}<span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">{clase === 'PRIMERA_CLASE' ? 'Primera clase' : 'Clase económica'}</span><h2 className="font-heading text-xl font-semibold">{origen} → {nombreDestino} · {flight.codigoVuelo}</h2><FlightTimeZones salidaFecha={flight.fechaSalida} salidaHora={flight.horaSalida} llegadaFecha={flight.fechaLlegada} llegadaHora={flight.horaLlegada} duracionMinutos={flight.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino}/><p className="text-sm">Precio normal <span className="line-through text-muted-foreground">COP {base.toLocaleString('es-CO')}</span></p><p className="text-sm">{usaDescuentoPromocional(titulo) ? `Descuento: COP ${discount.toLocaleString('es-CO')}` : `Tarifa promocional: COP ${price.toLocaleString('es-CO')}`}</p><p className="text-2xl font-bold text-emerald-700">COP {price.toLocaleString('es-CO')}</p><p className="text-sm">{promo.cuposDisponibles} cupos · vence <FormattedTimestamp value={promo.fechaExpiracion.toISOString()}/></p><ReservationIntentButton vueloId={flight.idVuelo} clase={clase} promocionId={promo.idPromocion} accion="RESERVAR" label="Reservar con promoción"/></Panel>
        }) : <Panel className="md:col-span-2"><p>No hay promociones vigentes en este momento. Consulta los vuelos programados.</p><Link className="mt-2 inline-block text-primary underline" href="/vuelos">Buscar vuelos</Link></Panel>}</div></>}
  </PageShell>
}
