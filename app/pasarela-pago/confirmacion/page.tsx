import { and, eq } from 'drizzle-orm'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { buttonVariants } from '@/components/ui/button-variants'
import { db } from '@/lib/db'
import { reservaCompra } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Pago confirmado' }

export default async function ConfirmacionPagoPage({ searchParams }: { searchParams: Promise<{ reservaId?: string }> }) {
  const user = await requerirUsuario(['cliente'])
  const { reservaId } = await searchParams
  const id = Number(reservaId)
  if (!Number.isSafeInteger(id) || id < 1) redirect('/mis-reservas')

  const [compra] = await db.select().from(reservaCompra).where(and(
    eq(reservaCompra.idReservaCompra, id),
    eq(reservaCompra.clienteId, user.id),
    eq(reservaCompra.tipo, 'COMPRA'),
    eq(reservaCompra.estado, 'PAGADA'),
  )).limit(1)
  if (!compra) redirect('/mis-reservas')

  return <PageShell titulo="Pago confirmado" descripcion={`El pago de la reserva ${compra.codigoReserva} se procesó correctamente.`} ancho="max-w-2xl">
    <PurchaseStepper current={5} />
    <Panel className="space-y-4 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-800">✓</div>
      <h2 className="font-heading text-xl font-semibold">Tu compra está confirmada</h2>
      <p role="status" className="rounded-lg border border-emerald-600/30 bg-emerald-50 p-4 text-sm text-emerald-900">
        Conservamos los tiquetes y las sillas asignadas. Código de reserva: <strong>{compra.codigoReserva}</strong>.
      </p>
      <p className="text-sm text-muted-foreground">Puedes consultar tus tiquetes o volver a tus reservas cuando quieras.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/mis-vuelos" className={cn(buttonVariants())}>Ver mis vuelos</Link>
        <Link href="/mis-reservas" className={cn(buttonVariants({ variant: 'outline' }))}>Ir a Mis reservas</Link>
      </div>
    </Panel>
  </PageShell>
}
