'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { cancelarCompra } from '@/app/actions/reservas'
import { ReservaActions } from '@/components/reserva-actions'
import { Button } from '@/components/ui/button'

export function AccionesCompra({ id, canCancel, reason }: { id: number; canCancel: boolean; reason?: string }) {
  const router = useRouter()
  async function cancel() {
    if (!window.confirm('¿Cancelar esta compra? El valor original se abonará a tu saldo y se liberarán sus cupos.')) return
    const result = await cancelarCompra(id)
    if (!result.success) toast.error(result.message)
    else { toast.success(result.message); router.refresh() }
  }
  return <div className="space-y-2">
    <Button type="button" variant="outline" size="sm" disabled={!canCancel} title={!canCancel ? reason : undefined} onClick={cancel}>Cancelar compra</Button>
    {!canCancel && reason && <p className="text-xs text-muted-foreground">{reason}</p>}
  </div>
}

export function AccionesTiqueteCompra({ id, canCancel, code, reason }: { id: number; canCancel: boolean; code: string; reason?: string }) {
  const router = useRouter()
  async function cancel() {
    if (!window.confirm('¿Cancelar esta compra? El valor original se abonará a tu saldo y se liberarán sus cupos.')) return
    const result = await cancelarCompra(id)
    if (!result.success) toast.error(result.message)
    else { toast.success(result.message); router.refresh() }
  }
  return <div className="flex flex-wrap items-center gap-2">
    <a href={`/check-in?codigo=${encodeURIComponent(code)}`} className="rounded-md border px-3 py-2 text-sm">Hacer check-in</a>
    {canCancel ? <Button type="button" variant="outline" size="sm" onClick={cancel}>Cancelar compra</Button> : reason && <span className="text-xs text-muted-foreground">{reason}</span>}
  </div>
}

export { ReservaActions }
