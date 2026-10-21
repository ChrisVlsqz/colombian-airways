import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Bell, MessageSquare, ShieldCheck, UserRound } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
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
  if (usuario?.rol === 'administrador') redirect('/admin/mensajes')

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
