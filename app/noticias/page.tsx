import Link from 'next/link'
import { and, desc, eq, gt, or, sql } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { obtenerUsuarioActual } from '@/lib/session'
import { ciudad, noticia, promocion, suscripcionNoticias, vuelo } from '@/lib/db/schema'
import { PageShell, Panel } from '@/components/page-shell'
import { SuscripcionControl } from '@/components/suscripcion-control'
import { alias } from 'drizzle-orm/pg-core'
import { FormattedFlightDateTime, FormattedNewsText, FormattedTimestamp } from '@/components/formatted-flight-time'
import { extraerContenidoNoticia } from '@/lib/noticias'
import { ANTICIPACION_MINIMA_COMPRA_MS } from '@/lib/vuelos'
import { calcularPrecioPromocional, usaDescuentoPromocional } from '@/lib/promociones'

export const metadata = { title: 'Noticias' }
export const dynamic = 'force-dynamic'
export default async function NoticiasPage() {
  const usuario = await obtenerUsuarioActual()
  if (usuario?.rol === 'administrador' && usuario.debeCambiarContrasena) redirect('/perfil?cambiar-contrasena=1')
  let activa = false
  if (usuario) {
    const [s] = await db.select({ activa: suscripcionNoticias.activa }).from(suscripcionNoticias).where(eq(suscripcionNoticias.userId, usuario.id)).limit(1)
    activa = s?.activa ?? false
  }
  const ciudadDestino = alias(ciudad, 'destino_ciudad')
  const feed = await db.select({ noticia, vuelo, promocion, origen: ciudad.nombre, destino: ciudadDestino.nombre, imagenDestino: ciudadDestino.imagenUrl })
    .from(noticia).innerJoin(vuelo, eq(vuelo.idVuelo, noticia.idVuelo))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(ciudadDestino, eq(ciudadDestino.idCiudad, vuelo.idCiudadDestino))
    .leftJoin(promocion, eq(promocion.idPromocion, noticia.idPromocion))
    .where(and(eq(noticia.activa, true), or(
      and(eq(noticia.tipo, 'VUELO'), eq(vuelo.estado, 'PROGRAMADO'), gt(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`, new Date(Date.now() + ANTICIPACION_MINIMA_COMPRA_MS))),
      and(eq(noticia.tipo, 'PROMOCION'), eq(vuelo.estado, 'PROGRAMADO'), gt(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`, new Date(Date.now() + ANTICIPACION_MINIMA_COMPRA_MS)), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0)),
      and(eq(noticia.tipo, 'CANCELACION'), eq(vuelo.estado, 'CANCELADO')),
    )))
    .orderBy(desc(noticia.createdAt)).limit(50)
  const general = await db.select().from(noticia).where(and(eq(noticia.activa, true), eq(noticia.tipo, 'GENERAL'))).orderBy(desc(noticia.createdAt)).limit(30)
  const mostrarPromociones = usuario?.rol === 'administrador' || (usuario?.rol === 'cliente' && activa)
  const publicacionesVuelo = mostrarPromociones ? feed : feed.filter(({ noticia: item }) => item.tipo !== 'PROMOCION')
  return <PageShell titulo="Noticias" descripcion="Recibe novedades y promociones de Colombian Airways.">
    <Panel className="flex flex-col gap-4"><h2 className="font-heading text-xl font-semibold">Suscripción a noticias</h2>
      {usuario?.rol === 'administrador' ? <Link href="/admin/noticias" className="inline-flex w-fit rounded-md bg-primary px-4 py-2 text-primary-foreground">Administrar noticias</Link> : usuario?.rol === 'cliente' ? activa ? <><p className="text-sm text-muted-foreground">Tu suscripción está activa. Puedes cambiar esta preferencia en <Link className="text-primary underline" href="/configuracion/preferencias">Configuración → Preferencias</Link>.</p><Link href="/noticias/promociones" className="w-fit text-sm font-medium text-primary underline">Consultar catálogo de promociones</Link></> : <><p className="text-sm text-muted-foreground">Suscríbete para acceder al catálogo de promociones vigentes.</p><SuscripcionControl activa={false}/></> : usuario ? <p>La suscripción está disponible para clientes.</p> : <p><Link className="text-primary underline" href="/iniciar-sesion">Inicia sesión</Link> o <Link className="text-primary underline" href="/registro">regístrate</Link> para suscribirte.</p>}
      {!usuario && <p className="text-sm text-muted-foreground">Inicia sesión y suscríbete para acceder al catálogo de promociones vigentes.</p>}
    </Panel>
    {general.length > 0 && <section className="mt-6"><h2 className="mb-4 font-heading text-xl font-semibold">Noticias generales</h2><div className="grid gap-4 sm:grid-cols-2">{general.map((item) => { const data = extraerContenidoNoticia(item.contenido); return <Panel key={item.idNoticia} className="overflow-hidden p-0">{data.imagen && <img src={data.imagen} alt={`Imagen: ${item.titulo}`} className="h-48 w-full object-cover"/>}<div className="space-y-2 p-6"><span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold uppercase text-slate-700">General</span><h2 className="font-heading text-xl font-semibold">{item.titulo}</h2><p className="whitespace-pre-wrap text-sm"><FormattedNewsText text={data.contenido}/></p><p className="text-xs text-muted-foreground">{item.createdAt.toLocaleDateString('es-CO')}</p></div></Panel> })}</div></section>}
    <div className="mt-6 grid gap-4 sm:grid-cols-2">{publicacionesVuelo.length ? publicacionesVuelo.map(({ noticia: item, vuelo: f, promocion: promo, origen, destino, imagenDestino }) => <Panel key={item.idNoticia} className="overflow-hidden p-0">
      {imagenDestino && <img src={imagenDestino} alt={`Destino ${destino}`} className="h-auto w-full object-contain" />}
      <div className="space-y-2 p-6"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${item.tipo === 'VUELO' ? 'bg-indigo-100 text-indigo-800' : item.tipo === 'PROMOCION' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>{item.tipo === 'PROMOCION' ? 'Promoción' : item.tipo === 'CANCELACION' ? 'Cancelación' : 'Nuevo vuelo'}</span><h2 className="font-heading text-xl font-semibold">{item.titulo}</h2><p className="whitespace-pre-wrap text-sm"><FormattedNewsText text={item.contenido}/></p>{item.tipo !== 'CANCELACION' && <p className="text-xs text-muted-foreground">{origen} → {destino} · salida local <FormattedFlightDateTime date={f.fechaSalida} time={f.horaSalida} /> · {f.codigoVuelo}</p>}{promo && <p className="text-sm font-medium text-primary">{usaDescuentoPromocional(item.titulo) ? `Descuento COP ${Number(promo.valorPromocional).toLocaleString('es-CO')}` : `Tarifa promocional COP ${Number(promo.valorPromocional).toLocaleString('es-CO')}`} · precio final COP {calcularPrecioPromocional(Number(item.titulo.includes('CLASE=PRIMERA_CLASE') ? f.costoPrimera : f.costoEconomica), Number(promo.valorPromocional), item.titulo).toLocaleString('es-CO')} · {promo.cuposDisponibles} cupos · vence <FormattedTimestamp value={promo.fechaExpiracion.toISOString()} /></p>}</div>
    </Panel>) : <Panel className="sm:col-span-2"><p className="text-sm text-muted-foreground">Aún no hay noticias vigentes.</p></Panel>}</div>
  </PageShell>
}
