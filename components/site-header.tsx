import Image from 'next/image'
import Link from 'next/link'
import { ShoppingCart } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { LogoutButton } from '@/components/logout-button'
import { UserAvatar } from '@/components/user-avatar'
import { TimeFormatToggle } from '@/components/time-format-toggle'
import type { UsuarioSesion } from '@/lib/session'
import { cn } from '@/lib/utils'

type Enlace = { href: string; etiqueta: string }

function enlacesPara(usuario: UsuarioSesion | null): Enlace[] {
  if (!usuario?.rol || !Object.hasOwn(ETIQUETA_ROL, usuario.rol)) {
    return [
      { href: '/', etiqueta: 'Inicio' },
      { href: '/vuelos', etiqueta: 'Vuelos' },
      { href: '/noticias', etiqueta: 'Noticias' },
    ]
  }
  if (usuario?.rol === 'root') {
    return [{ href: '/root', etiqueta: 'Panel root' }]
  }
  if (usuario?.rol === 'administrador') {
    return [
      { href: '/admin/dashboard', etiqueta: 'Panel' },
      { href: '/admin/vuelos', etiqueta: 'Vuelos' },
      { href: '/admin/vuelos/realizados', etiqueta: 'Realizados' },
      { href: '/admin/noticias', etiqueta: 'Noticias' },
      { href: '/admin/mensajes', etiqueta: 'Mensajes' },
      { href: '/perfil', etiqueta: 'Mi perfil' },
    ]
  }
  return [
    { href: '/', etiqueta: 'Inicio' },
    { href: '/vuelos', etiqueta: 'Vuelos' },
    { href: '/mis-compras-y-reservas', etiqueta: 'Mis tiquetes' },
    { href: '/gestion-financiera', etiqueta: 'Gestión financiera' },
    { href: '/noticias', etiqueta: 'Noticias' },
    { href: '/mensajes', etiqueta: 'Mensajes' },
    { href: '/perfil', etiqueta: 'Mi perfil' },
  ]
}

const ETIQUETA_ROL = { cliente: 'Cliente', administrador: 'Administrador', root: 'Root' } as const

export function SiteHeader({ usuario }: { usuario: UsuarioSesion | null }) {
  const enlaces = enlacesPara(usuario)
  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Colombian Airways, inicio">
          <Image
            src="/images/logo.png"
            alt="Colombian Airways"
            width={2048}
            height={768}
            priority
            className="h-14 w-auto"
          />
        </Link>

        <nav aria-label="Principal" className="hidden min-w-0 flex-1 xl:block">
          <ul className="flex flex-nowrap items-center gap-1.5">
            {enlaces.map((e) => (
              <li key={e.href} className="shrink-0">
                <Link
                  href={e.href}
                  className="whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-primary-foreground/85 transition-colors hover:bg-white/10 hover:text-primary-foreground"
                >
                  {e.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <TimeFormatToggle />
          {usuario?.rol && Object.hasOwn(ETIQUETA_ROL, usuario.rol) ? (
            <>
              {usuario?.rol !== 'root' && <Link href="/perfil" aria-label="Mi perfil" className="hidden items-center gap-2 sm:flex rounded-md hover:opacity-85">
                <UserAvatar nombre={usuario?.nombre ?? ''} imagen={usuario?.imagen ?? null} className="size-8" />
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-medium">{usuario?.usuario || usuario?.nombre}</span>
                  <span className="text-xs text-primary-foreground/70">
                    {usuario?.rol ? ETIQUETA_ROL[usuario.rol] : ''}
                  </span>
                </div>
              </Link>}
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/iniciar-sesion"
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'lg' }),
                  'text-primary-foreground hover:bg-white/10 hover:text-primary-foreground',
                )}
              >
                Iniciar sesión
              </Link>
              <Link
                href="/registro"
                className={cn(
                  buttonVariants({ size: 'lg' }),
                  'bg-white text-primary hover:bg-white/90',
                )}
              >
                Registrarse
              </Link>
            </>
          )}
          {usuario?.rol === 'cliente' && (
            <Link href="/carrito" aria-label="Carrito de compras" title="Carrito de compras" className="inline-flex size-10 items-center justify-center rounded-md text-primary-foreground hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <ShoppingCart className="size-5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {enlaces.length > 1 && (
        <nav aria-label="Principal móvil" className="border-t border-white/10 xl:hidden">
          <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-1">
            {enlaces.map((e) => (
              <li key={e.href} className="shrink-0">
                <Link
                  href={e.href}
                  className="block whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-primary-foreground/85 hover:bg-white/10"
                >
                  {e.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
