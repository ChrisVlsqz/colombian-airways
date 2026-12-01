'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

const links = [['/admin/dashboard','Panel'], ['/admin/vuelos','Vuelos'], ['/admin/noticias','Noticias'], ['/admin/mensajes','Mensajes'], ['/admin/configuracion/destinos','Configuración'], ['/perfil','Mi perfil']] as const

export function AdminSidebar() {
  const pathname = usePathname()
  return <nav aria-label="Secciones de administración" className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible">{links.map(([href,label]) => {
    const active = pathname === href || (href === '/admin/vuelos' && pathname.startsWith('/admin/vuelos/')) || (href === '/admin/configuracion/destinos' && pathname.startsWith('/admin/configuracion/'))
    return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={cn('shrink-0 rounded-md px-3 py-2 text-sm font-medium', active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>{label}</Link>
  })}</nav>
}

export function AdminSidebarShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 md:px-6"><aside className="md:sticky md:top-24 md:h-fit md:border-r md:pr-4"><p className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:block">Administración</p><AdminSidebar/></aside><div className="min-w-0">{children}</div></div>
}
