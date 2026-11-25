import Link from 'next/link'
import { cn } from '@/lib/utils'

export function PerfilSubtabs({ active }: { active: 'informacion' | 'seguridad' }) {
  return <nav aria-label="Secciones de perfil" className="mb-5 flex gap-2 border-b pb-3"><Link href="/perfil?seccion=informacion" aria-current={active === 'informacion' ? 'page' : undefined} className={cn('rounded-md px-3 py-2 text-sm font-medium', active === 'informacion' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}>Información</Link><Link href="/perfil?seccion=seguridad" aria-current={active === 'seguridad' ? 'page' : undefined} className={cn('rounded-md px-3 py-2 text-sm font-medium', active === 'seguridad' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}>Seguridad</Link></nav>
}
