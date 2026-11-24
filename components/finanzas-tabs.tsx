import Link from 'next/link'

const TABS = [
  { href: '/gestion-financiera/saldo', label: 'Saldo y movimientos', key: 'saldo' },
  { href: '/gestion-financiera/tarjetas', label: 'Mis tarjetas', key: 'tarjetas' },
] as const

export function FinanzasTabs({ active }: { active: 'saldo' | 'tarjetas' }) {
  return (
    <nav aria-label="Gestión financiera" className="mb-6 border-b">
      <ul className="flex gap-6">
        {TABS.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              aria-current={active === tab.key ? 'page' : undefined}
              className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-medium transition-colors ${
                active === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
              }`}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
