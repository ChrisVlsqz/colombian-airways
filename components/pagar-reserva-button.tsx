'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { prepararPagoReserva } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'

export function PagarReservaButton({ reservaId, label = 'Pagar ahora', className }: { reservaId: number; label?: string; className?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  function openPayment() {
    startTransition(async () => {
      try {
        const result = await prepararPagoReserva(reservaId)
        if (!result.success) {
          toast.error(result.message ?? 'No fue posible iniciar el pago de la reserva.')
          return
        }
        router.push('/pasarela-pago')
      } catch {
        toast.error('No fue posible iniciar el pago. Actualiza la página e inténtalo de nuevo.')
      }
    })
  }
  return <Button type="button" size="sm" className={className} disabled={pending} onClick={openPayment}>{pending ? 'Abriendo pasarela…' : label}</Button>
}
