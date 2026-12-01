'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import type { UsuarioSesion } from '@/lib/session'
import { cn } from '@/lib/utils'

const enlacesVisitante = [
  ['/','Inicio'], ['/vuelos','Vuelos'], ['/check-in','Check-in'], ['/noticias','Noticias'],
] as const

const enlacesCliente = [
  ['/','Inicio'], ['/vuelos','Buscar vuelos'], ['/recomendados','Recomendados para ti'], ['/check-in','Check-in'], ['/noticias','Noticias'], ['/mensajes','Mensajes'],
  ['/mis-reservas','Mis reservas'], ['/mis-vuelos','Mis vuelos'], ['/gestion-financiera','Gestión financiera'],
  ['/configuracion/preferencias','Configuración'], ['/perfil','Mi perfil'],
] as const

export function PublicSidebarShell({ usuario, children }: { usuario: UsuarioSesion | null; children: ReactNode }) {
  const pathname = usePathname()
  if (usuario?.rol === 'administrador' || usuario?.rol === 'root' || pathname.startsWith('/admin') || pathname.startsWith('/root')) return children
  const cliente = usuario?.rol === 'cliente'
  const enlaces = cliente ? enlacesCliente : enlacesVisitante

  return <div className="grid w-full flex-1 gap-0 py-0 md:grid-cols-[200px_minmax(0,1fr)]">
    <aside className="px-4 pt-5 md:sticky md:top-24 md:h-fit md:border-r md:pr-4">
      <p className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:block">{cliente ? 'Mi espacio' : 'Explorar'}</p>
      <nav aria-label={cliente ? 'Secciones del cliente' : 'Navegación pública'} className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
        {enlaces.map(([href, etiqueta]) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={cn('shrink-0 rounded-md px-3 py-2 text-sm font-medium', active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>{etiqueta}</Link>
        })}
      </nav>
    </aside>
    <div className="min-w-0">{children}</div>
  </div>
}
