import Link from 'next/link'
import { and, eq } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { buttonVariants } from '@/components/ui/button'
import { db } from '@/lib/db'
import { reservaCompra } from '@/lib/db/schema'
import { cn } from '@/lib/utils'
import { requerirUsuario } from '@/lib/session'
import { redirect } from 'next/navigation'

export const metadata = { title: 'Compra confirmada' }

export default async function ConfirmacionCompraPage({ searchParams }: { searchParams: Promise<{ codigo?: string }> }) {
  const user = await requerirUsuario(['cliente'])
  const { codigo } = await searchParams
  if (!codigo || codigo.length > 100) redirect('/mis-compras-y-reservas')
  const [purchase] = await db.select({ codigo: reservaCompra.codigoReserva, total: reservaCompra.valorTotal, fecha: reservaCompra.createdAt })
    .from(reservaCompra)
    .where(and(eq(reservaCompra.codigoReserva, codigo), eq(reservaCompra.clienteId, user.id), eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')))
    .limit(1)
  if (!purchase) redirect('/mis-compras-y-reservas')

  return (
    <PageShell titulo="Compra confirmada" descripcion="Tus tiquetes quedaron registrados correctamente." ancho="max-w-3xl">
      <PurchaseStepper current={5} />
      <Panel className="text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-800" aria-hidden="true">✓</div>
        <h2 className="mt-4 font-heading text-2xl font-semibold">¡Gracias por tu compra!</h2>
        <p className="mt-2 text-muted-foreground">Código de compra: <strong className="text-foreground">{purchase.codigo}</strong></p>
        <p className="mt-1 text-muted-foreground">Total pagado: <strong className="text-foreground">COP {Number(purchase.total).toLocaleString('es-CO')}</strong></p>
        <p className="mt-1 text-sm text-muted-foreground">{purchase.fecha.toLocaleString('es-CO', { timeZone: 'America/Bogota' })}</p>
        <Link href="/mis-compras-y-reservas" className={cn(buttonVariants(), 'mt-6')}>Ver mis compras y reservas</Link>
      </Panel>
    </PageShell>
  )
}
