import Link from 'next/link'
import { and, asc, count, desc, eq, gte } from 'drizzle-orm'
import { CalendarDays, MessageSquare, Newspaper, PlaneTakeoff } from 'lucide-react'
import { DashboardShortcut } from '@/components/dashboard-shortcut'
import { DashboardWelcome } from '@/components/dashboard-welcome'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { Panel } from '@/components/page-shell'
import { buttonVariants } from '@/components/ui/button'
import { db } from '@/lib/db'
import { ciudad, noticia, vuelo } from '@/lib/db/schema'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'
import { cn } from '@/lib/utils'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Panel de administración' }

function hoyEnBogota() {
  const values = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const value = (key: string) => values.find((part) => part.type === key)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}

export default async function AdminDashboardPage() {
  const usuario = await requerirUsuario(['administrador'])
  const destino = await import('drizzle-orm/pg-core').then(({ alias }) => alias(ciudad, 'dashboard_destino'))
  const [flightRows, news, newsCount] = await Promise.all([
    db.select({ flight: vuelo, origin: ciudad.nombre, destination: destino.nombre, originZone: ciudad.zonaHoraria, destinationZone: destino.zonaHoraria })
      .from(vuelo)
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
      .innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
      .where(and(eq(vuelo.estado, 'PROGRAMADO'), gte(vuelo.fechaSalida, hoyEnBogota())))
      .orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)),
    db.select({ id: noticia.idNoticia, title: noticia.titulo, createdAt: noticia.createdAt })
      .from(noticia).where(eq(noticia.activa, true)).orderBy(desc(noticia.createdAt)).limit(5),
    db.select({ total: count() }).from(noticia).where(eq(noticia.activa, true)),
  ])
  const now = new Date()
  const upcomingFlights = flightRows.filter(({ flight, originZone }) => {
    try {
      return convertirHoraLocalAInstante(`${flight.fechaSalida}T${flight.horaSalida.slice(0, 5)}`, originZone) > now
    } catch {
      return false
    }
  })
  const upcoming = upcomingFlights.slice(0, 5)
  const publishedNewsCount = newsCount[0]?.total ?? 0

  const shortcuts = [
    { href: '/admin/vuelos', icono: PlaneTakeoff, categoria: 'Operación', titulo: 'Programar y gestionar vuelos', detalle: 'Crea vuelos y administra los horarios publicados.' },
    { href: '/admin/noticias', icono: Newspaper, categoria: 'Comunicación', titulo: 'Administrar noticias', detalle: 'Publica novedades y mantén informados a los viajeros.' },
    { href: '/admin/mensajes', icono: MessageSquare, categoria: 'Atención', titulo: 'Responder mensajes', detalle: 'Revisa y responde las consultas de los clientes.' },
  ]

  return (
    <main>
      <DashboardWelcome
        nombre={usuario.nombre}
        etiqueta="Centro de operaciones"
        descripcion="Bienvenido a tu espacio de administración. Revisa la operación, mantén las noticias al día y atiende a los viajeros desde un solo lugar."
        accionPrincipal={{ href: '/admin/vuelos', label: 'Gestionar vuelos' }}
        accionSecundaria={{ href: '/admin/noticias', label: 'Publicar noticia' }}
        resumen={
          <aside className="rounded-2xl border border-white/20 bg-[#11151c]/70 p-5 shadow-2xl backdrop-blur-md sm:p-6" aria-label="Indicadores del panel">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/65">Vista rápida</p>
                <h2 className="mt-1 font-heading text-xl font-semibold">Operación actual</h2>
              </div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-white/10 text-white">
                <CalendarDays className="size-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-xs leading-relaxed text-white/70">Próximos vuelos</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{upcomingFlights.length}</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-xs leading-relaxed text-white/70">Noticias activas</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{publishedNewsCount}</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-white/65">Los indicadores se actualizan con la información publicada en el sistema.</p>
          </aside>
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-14">
        <section aria-labelledby="admin-shortcuts">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary">Accesos rápidos</p>
            <h2 id="admin-shortcuts" className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">¿Qué necesitas gestionar?</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {shortcuts.map((acceso) => (
              <DashboardShortcut key={acceso.href} href={acceso.href} icon={acceso.icono} categoria={acceso.categoria} titulo={acceso.titulo} descripcion={acceso.detalle} />
            ))}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="admin-summary">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary">Información reciente</p>
              <h2 id="admin-summary" className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">Resumen de operación</h2>
            </div>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">Consulta los vuelos próximos y las últimas noticias activas.</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <section className="space-y-4" aria-labelledby="proximos-vuelos">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 id="proximos-vuelos" className="font-heading text-xl font-semibold">Próximos vuelos</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{upcomingFlights.length} programado{upcomingFlights.length === 1 ? '' : 's'}</p>
                </div>
                <Link href="/admin/vuelos" className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}>Ver gestión</Link>
              </div>
              {upcoming.length ? upcoming.map(({ flight, origin, destination: destinationName, originZone, destinationZone }) => (
                <Panel key={flight.idVuelo} className="space-y-2 p-5 md:p-6">
                  <p className="font-semibold">{flight.codigoVuelo} <span className="text-muted-foreground">·</span> {origin} <span className="text-primary">→</span> {destinationName}</p>
                  <FlightTimeZones salidaFecha={flight.fechaSalida} salidaHora={flight.horaSalida} llegadaFecha={flight.fechaLlegada} llegadaHora={flight.horaLlegada} duracionMinutos={flight.duracionMinutos} zonaOrigen={originZone} zonaDestino={destinationZone} />
                </Panel>
              )) : (
                <Panel className="flex min-h-36 flex-col items-center justify-center text-center">
                  <PlaneTakeoff className="size-7 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 font-medium">No hay vuelos próximos</p>
                  <p className="mt-1 text-sm text-muted-foreground">Los vuelos que programes aparecerán aquí.</p>
                </Panel>
              )}
            </section>

            <section className="space-y-4" aria-labelledby="noticias-publicadas">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 id="noticias-publicadas" className="font-heading text-xl font-semibold">Noticias publicadas</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{publishedNewsCount} activa{publishedNewsCount === 1 ? '' : 's'}</p>
                </div>
                <Link href="/admin/noticias" className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}>Administrar</Link>
              </div>
              {news.length ? news.map((item) => (
                <Panel key={item.id} className="p-5 md:p-6">
                  <h4 className="font-semibold">{item.title}</h4>
                  <p className="mt-2 text-sm text-muted-foreground">Publicada el {item.createdAt.toLocaleDateString('es-CO')}</p>
                </Panel>
              )) : (
                <Panel className="flex min-h-36 flex-col items-center justify-center text-center">
                  <Newspaper className="size-7 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 font-medium">Aún no hay noticias activas</p>
                  <p className="mt-1 text-sm text-muted-foreground">Las noticias publicadas se mostrarán en este resumen.</p>
                </Panel>
              )}
            </section>
          </div>
        </section>
      </div>
    </main>
  )
}
