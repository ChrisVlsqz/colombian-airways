import Image from 'next/image'
import Link from 'next/link'
import { ClipboardList } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { LogoutButton } from '@/components/logout-button'
import { UserAvatar } from '@/components/user-avatar'
import type { UsuarioSesion } from '@/lib/session'
import { cn } from '@/lib/utils'

const ETIQUETA_ROL = { cliente: 'Cliente', administrador: 'Administrador', root: 'Root' } as const

export function SiteHeader({ usuario }: { usuario: UsuarioSesion | null }) {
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

        <div className="ml-auto flex items-center gap-2">
          {usuario?.rol && Object.hasOwn(ETIQUETA_ROL, usuario.rol) ? (
            <>
              {usuario.rol === 'cliente' && <Link href="/mis-reservas" aria-label="Mis reservas" title="Mis reservas" className="inline-flex size-9 items-center justify-center rounded-md text-primary-foreground hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><ClipboardList className="size-5" aria-hidden="true" /></Link>}
              {usuario?.rol !== 'root' && <Link href="/perfil" aria-label="Mi perfil" className={cn('items-center gap-2 rounded-md hover:opacity-85', usuario.rol === 'cliente' ? 'flex' : 'hidden sm:flex')}>
                <UserAvatar nombre={usuario?.nombre ?? ''} imagen={usuario?.imagen ?? null} className="size-8" />
                <div className="hidden flex-col leading-tight sm:flex">
                  <span className="text-sm font-medium">{usuario?.usuario || usuario?.nombre}</span>
                  <span className="text-xs text-primary-foreground/70">
                    {usuario?.rol ? ETIQUETA_ROL[usuario.rol] : ''}
                  </span>
                </div>
              </Link>}
              <LogoutButton iconOnly={usuario.rol === 'cliente'} />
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
        </div>
      </div>

    </header>
  )
}
