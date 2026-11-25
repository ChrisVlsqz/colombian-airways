import type { ReactNode } from 'react'
import { AdminSidebar } from '@/components/admin-sidebar'

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 md:px-6">
    <aside className="md:sticky md:top-24 md:h-fit md:border-r md:pr-4"><p className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:block">Administración</p><AdminSidebar/></aside>
    <div className="min-w-0">{children}</div>
  </div>
}
