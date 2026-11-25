'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const tabs = [
  ['/root', 'Panel'], ['/root/gestion-usuarios', 'Gestión usuarios'], ['/root/administradores', 'Administradores'], ['/root/auditoria', 'Auditoría'], ['/root/seguridad', 'Seguridad'],
] as const

export function RootTabs() {
  const actual = usePathname()
  return <nav aria-label="Secciones root" className="flex flex-col gap-1">{tabs.map(([href, label]) => <Link key={href} href={href} aria-current={href === actual ? 'page' : undefined} className={cn('rounded-md px-3 py-2 text-sm font-medium', href === actual ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>{label}</Link>)}</nav>
}
