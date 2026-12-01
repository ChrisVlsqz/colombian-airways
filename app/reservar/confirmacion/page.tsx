import { and, eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { buttonVariants } from '@/components/ui/button-variants'
import { db } from '@/lib/db'
import { reservaCompra } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { cn } from '@/lib/utils'
import { PagarReservaButton } from '@/components/pagar-reserva-button'
import { PurchaseStepper } from '@/components/purchase-stepper'

export const metadata = { title: 'Reserva confirmada' }
export default async function ReservaConfirmadaPage({ searchParams }: { searchParams: Promise<{ reservaId?: string }> }) {
  const user = await requerirUsuario(['cliente'])
  const { reservaId } = await searchParams
  const id = Number(reservaId)
  if (!Number.isSafeInteger(id) || id < 1) redirect('/mis-reservas')
  const [reserva] = await db.select().from(reservaCompra).where(and(eq(reservaCompra.idReservaCompra,id),eq(reservaCompra.clienteId,user.id),eq(reservaCompra.tipo,'RESERVA'))).limit(1)
  if (!reserva) redirect('/mis-reservas')
  return <PageShell titulo="Reserva confirmada" descripcion={`Tu reserva ${reserva.codigoReserva} está lista. Los asientos quedan protegidos hasta su vencimiento.`} ancho="max-w-2xl">
    <PurchaseStepper current={3} />
    <Panel className="space-y-4 text-center"><div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-800">✓</div><h2 className="font-heading text-xl font-semibold">¿Quieres completar la compra ahora?</h2><p className="text-sm text-muted-foreground">Puedes pagarla ahora o volver a Mis reservas y hacerlo más tarde.</p><div className="flex flex-wrap justify-center gap-3"><a href="/mis-reservas" className={cn(buttonVariants({variant:'outline'}))}>Ir a Mis reservas</a><PagarReservaButton reservaId={id} label="Pagar reserva"/></div></Panel>
  </PageShell>
}
