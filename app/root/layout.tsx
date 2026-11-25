import type { ReactNode } from 'react'
import { RootTabs } from '@/components/root-tabs'

export default function RootLayout({ children }: { children: ReactNode }) {
  return <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8 md:px-6">
    <aside className="md:sticky md:top-24 md:h-fit md:border-r md:pr-4"><p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Administración root</p><RootTabs/></aside>
    <div className="min-w-0">{children}</div>
  </div>
}
