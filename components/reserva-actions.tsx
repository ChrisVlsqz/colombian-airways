'use client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cancelarReserva, cancelarCompra } from '@/app/actions/reservas'
import { PagarReservaButton } from '@/components/pagar-reserva-button'
export function ReservaActions({ id, tipo = 'RESERVA' }: { id: number; tipo?: 'RESERVA' | 'COMPRA' }) {
  const router = useRouter()
  async function cancel() {
    const compra = tipo === 'COMPRA'
    const message = compra ? '¿Cancelar esta compra? Se reintegrará a tu saldo el valor de los tiquetes y las sillas quedarán disponibles.' : '¿Cancelar esta reserva? Los cupos y las sillas retenidos quedarán disponibles para otros viajeros.'
    if (!window.confirm(message)) return
    const result = compra ? await cancelarCompra(id) : await cancelarReserva(id)
    if (!result.success) toast.error(result.message)
    else { toast.success(result.message); router.refresh() }
  }
  return <div className="mt-3 flex flex-wrap gap-2">
    {tipo === 'RESERVA' && <PagarReservaButton reservaId={id}/>}
    <Button type="button" size="sm" variant="outline" onClick={cancel}>Cancelar reserva</Button>
  </div>
}
