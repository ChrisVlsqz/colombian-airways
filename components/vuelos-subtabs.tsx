import Link from 'next/link'
import { cn } from '@/lib/utils'

const tabs = [['/admin/vuelos?vista=programar','Programar vuelo'], ['/admin/vuelos?vista=programados','Programados'], ['/admin/vuelos?vista=cancelados','Cancelados'], ['/admin/vuelos?vista=realizados','Realizados']] as const
export function VuelosSubtabs({ actual }: { actual: 'programar' | 'programados' | 'cancelados' | 'realizados' }) {
  return <nav aria-label="Vistas de vuelos" className="mb-5 flex flex-wrap gap-2 border-b pb-3">{tabs.map(([href,label], index) => {
    const key = index === 0 ? 'programar' : index === 1 ? 'programados' : index === 2 ? 'cancelados' : 'realizados'
    return <Link key={href} href={href} aria-current={actual === key ? 'page' : undefined} className={cn('rounded-md px-3 py-2 text-sm font-medium', actual === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>{label}</Link>
  })}</nav>
}
