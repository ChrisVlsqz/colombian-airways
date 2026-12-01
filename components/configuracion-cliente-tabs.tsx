import Link from 'next/link'

export function ConfiguracionClienteTabs() {
  return <nav aria-label="Secciones de configuración" className="mb-5 flex gap-2 border-b pb-3">
    <Link href="/configuracion/preferencias" aria-current="page" className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">Preferencias</Link>
  </nav>
}
