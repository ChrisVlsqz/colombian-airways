import Link from 'next/link'
import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { FormattedTimestamp } from '@/components/formatted-flight-time'
import { FinanzasTabs } from '@/components/finanzas-tabs'
import { PageShell, Panel } from '@/components/page-shell'
import { SaldoRecargaForm } from '@/components/saldo-recarga-form'
import type { TarjetaCliente } from '@/components/tarjetas-manager'
import { buttonVariants } from '@/components/ui/button-variants'
import { db } from '@/lib/db'
import { cuentaFinanciera, movimientoFinanciero, tarjeta } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Saldo y movimientos' }
const formatosTipo: Record<string, string> = { RECARGA: 'Recarga', DEBITO: 'Débito', REINTEGRO: 'Reintegro' }

function fechaValida(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export default async function SaldoPage({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string; tipo?: string }> }) {
  const usuario = await requerirUsuario(['cliente'])
  const filtros = await searchParams
  await db.insert(cuentaFinanciera).values({ userId: usuario.id }).onConflictDoNothing()
  const [cuenta] = await db.select().from(cuentaFinanciera).where(eq(cuentaFinanciera.userId, usuario.id)).limit(1)
  const cards = await db.select({ id: tarjeta.idTarjeta, tipo: tarjeta.tipo, titular: tarjeta.titular, ultimosCuatro: tarjeta.ultimosCuatro, franquicia: tarjeta.franquicia, mes: tarjeta.mesVencimiento, anio: tarjeta.anioVencimiento })
    .from(tarjeta).where(eq(tarjeta.userId, usuario.id)).orderBy(desc(tarjeta.createdAt))
  const conditions = [eq(movimientoFinanciero.cuentaId, cuenta!.id)]
  if (fechaValida(filtros.desde)) conditions.push(gte(movimientoFinanciero.createdAt, new Date(`${filtros.desde}T00:00:00`)))
  if (fechaValida(filtros.hasta)) conditions.push(lte(movimientoFinanciero.createdAt, new Date(`${filtros.hasta}T23:59:59.999`)))
  if (Object.hasOwn(formatosTipo, filtros.tipo ?? '')) conditions.push(eq(movimientoFinanciero.tipo, filtros.tipo!))
  const movimientos = await db.select().from(movimientoFinanciero).where(and(...conditions)).orderBy(desc(movimientoFinanciero.createdAt)).limit(500)

  return <PageShell titulo="Saldo y movimientos" descripcion="Consulta tu saldo, revisa el histórico y recarga con una tarjeta registrada." ancho="max-w-5xl" acciones={<Link href="/gestion-financiera/tarjetas" className={cn(buttonVariants({ variant: 'outline' }))}>Gestionar tarjetas</Link>}>
    <FinanzasTabs active="saldo" />
    <Panel className="mb-5"><p className="text-sm text-muted-foreground">Saldo disponible</p><p className="mt-1 text-3xl font-bold">COP {Number(cuenta?.saldo ?? 0).toLocaleString('es-CO')}</p></Panel>
    <Panel className="mb-5 space-y-4"><div><h2 className="font-heading text-xl font-semibold">Agregar saldo</h2><p className="text-sm text-muted-foreground">Elige una tarjeta vigente y el monto a recargar.</p></div>{cards.length ? <SaldoRecargaForm tarjetas={cards as TarjetaCliente[]}/> : <p className="text-sm">Agrega primero una tarjeta para poder recargar. <Link className="text-primary underline" href="/gestion-financiera/tarjetas">Registrar tarjeta</Link></p>}</Panel>
    <Panel><div className="mb-4"><h2 className="font-heading text-xl font-semibold">Histórico de movimientos</h2><p className="text-sm text-muted-foreground">Los movimientos son registros contables inmutables.</p></div>
      <form method="get" className="mb-4 grid gap-3 sm:grid-cols-4"><label className="flex flex-col gap-1 text-sm">Desde<input type="date" name="desde" defaultValue={fechaValida(filtros.desde) ? filtros.desde : ''} className="h-10 rounded-md border bg-background px-3"/></label><label className="flex flex-col gap-1 text-sm">Hasta<input type="date" name="hasta" defaultValue={fechaValida(filtros.hasta) ? filtros.hasta : ''} className="h-10 rounded-md border bg-background px-3"/></label><label className="flex flex-col gap-1 text-sm">Tipo<select name="tipo" defaultValue={Object.hasOwn(formatosTipo, filtros.tipo ?? '') ? filtros.tipo : ''} className="h-10 rounded-md border bg-background px-3"><option value="">Todos</option>{Object.entries(formatosTipo).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button className="self-end rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Filtrar</button></form>
      <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b text-muted-foreground"><th className="p-3">Fecha</th><th className="p-3">Tipo</th><th className="p-3">Valor</th><th className="p-3">Referencia</th></tr></thead><tbody>{movimientos.map(row => <tr key={row.idMovimiento} className="border-b last:border-0"><td className="p-3"><FormattedTimestamp value={row.createdAt.toISOString()}/></td><td className="p-3">{formatosTipo[row.tipo] ?? row.tipo}</td><td className="p-3">COP {Number(row.valor).toLocaleString('es-CO')}</td><td className="p-3 font-mono text-xs">{row.referencia}</td></tr>)}{!movimientos.length && <tr><td colSpan={4} className="p-5 text-center text-muted-foreground">No hay movimientos para los filtros seleccionados.</td></tr>}</tbody></table></div>
    </Panel>
  </PageShell>
}
