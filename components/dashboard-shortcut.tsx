import Link from 'next/link'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'

export function DashboardShortcut({
  href,
  icon: Icon,
  categoria,
  titulo,
  descripcion,
}: {
  href: string
  icon: LucideIcon
  categoria: string
  titulo: string
  descripcion: string
}) {
  return (
    <Link
      href={href}
      className="group relative flex min-h-48 flex-col rounded-2xl border bg-card p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:p-6"
    >
      <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <ArrowUpRight className="absolute right-5 top-5 size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
      <span className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{categoria}</span>
      <h3 className="mt-1.5 font-heading text-lg font-semibold">{titulo}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{descripcion}</p>
    </Link>
  )
}
