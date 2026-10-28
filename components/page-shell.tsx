import { cn } from '@/lib/utils'

export function PageShell({
  titulo,
  descripcion,
  children,
  ancho = 'max-w-3xl',
  acciones,
}: {
  titulo: string
  descripcion?: React.ReactNode
  children: React.ReactNode
  ancho?: string
  acciones?: React.ReactNode
}) {
  return (
    <main className={cn('mx-auto w-full px-4 py-10 md:py-14', ancho)}>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold text-balance">{titulo}</h1>
          {descripcion && <p className="mt-2 text-pretty text-muted-foreground">{descripcion}</p>}
        </div>
        {acciones}
      </div>
      {children}
    </main>
  )
}

export function Panel({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cn('rounded-xl border bg-card p-6 shadow-xs md:p-8', className)}>{children}</section>
}
