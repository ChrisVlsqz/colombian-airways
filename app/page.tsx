import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  ArrowRight,
  Bell,
  CreditCard,
  Headphones,
  MessageSquare,
  Newspaper,
  Plane,
  ShieldCheck,
  ShoppingCart,
  TicketCheck,
  UserRound,
} from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { DashboardShortcut } from '@/components/dashboard-shortcut'
import { DashboardWelcome } from '@/components/dashboard-welcome'
import { HomeRecommendedFlights, type HomeRecommendedFlight } from '@/components/home-recommended-flights'
import { vuelosInicialesDisponibles } from '@/app/actions/busqueda'
import { obtenerRecomendaciones } from '@/app/actions/reservas'
import { obtenerUsuarioActual } from '@/lib/session'
import { cn } from '@/lib/utils'

const SERVICIOS = [
  {
    icono: UserRound,
    titulo: 'Tu cuenta en un solo lugar',
    texto: 'Regístrate una vez y administra tus datos personales, imagen de perfil y contraseña cuando quieras.',
  },
  {
    icono: Bell,
    titulo: 'Noticias y promociones',
    texto: 'Suscríbete a nuestro feed y entérate primero de nuevas rutas y tarifas especiales.',
  },
  {
    icono: MessageSquare,
    titulo: 'Atención directa',
    texto: 'Escríbele a nuestro equipo de administradores y recibe respuesta desde tu cuenta.',
  },
  {
    icono: ShieldCheck,
    titulo: 'Seguridad primero',
    texto: 'Contraseñas cifradas, bloqueo ante intentos fallidos y cierre de sesión por inactividad.',
  },
]

export default async function InicioPage() {
  const usuario = await obtenerUsuarioActual()
  if (usuario?.rol === 'root') redirect(usuario.debeCambiarContrasena ? '/root/cambiar-contrasena' : '/root')
  if (usuario?.rol === 'administrador') redirect('/admin/dashboard')

  if (usuario?.rol === 'cliente') {
    const recomendacion = await obtenerRecomendaciones()
    const vuelos: HomeRecommendedFlight[] = recomendacion.flights.slice(0, 4).map((flight) => ({
      ...flight,
      promotions: flight.promotions.flatMap((promo) =>
        promo.className === 'PRIMERA_CLASE' || promo.className === 'CLASE_ECONOMICA'
          ? [{ ...promo, className: promo.className }]
          : [],
      ),
    }))
    const accesos = [
      { href: '/vuelos', icono: Plane, categoria: 'Explora', titulo: 'Buscar vuelos', detalle: 'Encuentra rutas y consulta las tarifas disponibles.' },
      { href: '/mis-vuelos', icono: TicketCheck, categoria: 'Tus viajes', titulo: 'Mis vuelos', detalle: 'Consulta los vuelos confirmados y pagados.' },
      { href: '/mis-reservas', icono: ShoppingCart, categoria: 'Continúa', titulo: 'Mis reservas', detalle: 'Paga o administra las reservas vigentes.' },
      { href: '/gestion-financiera', icono: CreditCard, categoria: 'Tu cuenta', titulo: 'Gestión financiera', detalle: 'Consulta tu saldo, movimientos y tarjetas registradas.' },
    ]
    return (
      <main>
        <DashboardWelcome
          nombre={usuario.nombre}
          etiqueta="Tu espacio de viaje"
          descripcion="Qué bueno tenerte a bordo. Busca tu próximo destino y administra tus viajes, reservas y pagos desde un solo lugar."
          accionPrincipal={{ href: '/vuelos', label: 'Explorar vuelos' }}
          accionSecundaria={{ href: '/mis-vuelos', label: 'Ver mis vuelos' }}
        />

        <HomeRecommendedFlights flights={vuelos} cliente />

        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-14">
          <section aria-labelledby="cliente-accesos">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary">Tu cuenta</p>
                <h2 id="cliente-accesos" className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">¿Qué quieres hacer hoy?</h2>
              </div>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">Accede rápidamente a las herramientas para planear y gestionar tu experiencia.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {accesos.map((acceso) => (
                <DashboardShortcut key={acceso.href} href={acceso.href} icon={acceso.icono} categoria={acceso.categoria} titulo={acceso.titulo} descripcion={acceso.detalle} />
              ))}
            </div>
          </section>

          <section aria-label="Más opciones de cuenta" className="mt-8 flex flex-col gap-5 rounded-2xl border bg-secondary/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-xs">
                <Headphones className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-lg font-semibold">Estamos aquí para ayudarte</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">Consulta las novedades de Colombian Airways o escríbenos si necesitas asistencia.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <Link href="/noticias" className={cn(buttonVariants({ variant: 'outline' }))}><Newspaper className="mr-2 size-4" aria-hidden="true" />Noticias</Link>
              <Link href="/mensajes" className={cn(buttonVariants())}>Contactar soporte<ArrowRight className="ml-2 size-4" aria-hidden="true" /></Link>
            </div>
          </section>
        </div>
      </main>
    )
  }

  const resultadoVuelos = await vuelosInicialesDisponibles()
  const vuelosVisitante: HomeRecommendedFlight[] = (resultadoVuelos.vuelos ?? []).map((flight) => ({
    id: flight.id,
    code: flight.codigo,
    origin: flight.origen,
    destination: flight.destino,
    destinationImage: flight.imagenDestino,
    date: flight.fechaSalida,
    time: flight.horaSalida,
    arrivalDate: flight.fechaLlegada,
    arrivalTime: flight.horaLlegada,
    duration: flight.duracion,
    zoneOrigin: flight.zonaOrigen,
    zoneDestination: flight.zonaDestino,
    seatsFirst: flight.disponiblesPrimera,
    seatsEconomy: flight.disponiblesEconomica,
    priceFirst: Number(flight.costoPrimera),
    priceEconomy: Number(flight.costoEconomica),
    promotions: flight.promociones.map((promo) => ({ id: promo.id, className: promo.clase as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA', title: '', price: Number(promo.tarifa), seats: promo.cupos })),
  })).sort((a, b) => Number(b.promotions.length > 0) - Number(a.promotions.length > 0)).slice(0, 4)

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-[#1b1d22] text-white">
        <Image
          src="/images/hero.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-55"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1b1d22] via-[#1b1d22]/70 to-transparent" />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-24 md:py-32">
          <p className="text-sm font-semibold uppercase tracking-widest text-white/70">
            Vuelos nacionales e internacionales
          </p>
          <h1 className="max-w-2xl text-balance font-heading text-4xl font-bold leading-tight md:text-6xl">
            {usuario ? `Hola, ${usuario.nombre.split(' ')[0]}. ¿A dónde volamos hoy?` : 'Vuela por Colombia y el mundo'}
          </h1>
          <p className="max-w-xl text-pretty text-lg text-white/80">
            Compra y reserva tus tiquetes aéreos en línea con Colombian Airways, de forma rápida y segura.
          </p>
          <div className="flex flex-wrap gap-3">
            {usuario ? (
              <>
                <Link href="/noticias" className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 text-base')}>
                  Ver noticias
                </Link>
                <Link
                  href="/mensajes"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'lg' }),
                    'h-11 border-white/40 bg-transparent px-5 text-base text-white hover:bg-white/10 hover:text-white',
                  )}
                >
                  Escribir a soporte
                </Link>
              </>
            ) : (
              <>
                <Link href="/registro" className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 text-base')}>
                  Crear cuenta
                </Link>
                <Link
                  href="/iniciar-sesion"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'lg' }),
                    'h-11 border-white/40 bg-transparent px-5 text-base text-white hover:bg-white/10 hover:text-white',
                  )}
                >
                  Iniciar sesión
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <HomeRecommendedFlights flights={vuelosVisitante} />

      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="servicios">
        <h2 id="servicios" className="font-heading text-2xl font-semibold md:text-3xl">
          Todo lo que necesitas para tu próximo viaje
        </h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Muy pronto podrás buscar vuelos, reservar y comprar tiquetes directamente desde tu cuenta.
        </p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICIOS.map(({ icono: Icono, titulo, texto }) => (
            <li key={titulo} className="flex flex-col gap-3 rounded-xl border bg-card p-6">
              <span className="flex size-11 items-center justify-center rounded-lg bg-accent text-primary">
                <Icono className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-semibold">{titulo}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{texto}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
