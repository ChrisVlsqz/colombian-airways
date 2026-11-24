'use client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { cancelarReserva } from '@/app/actions/reservas'
export function ReservaActions({ id }: { id: number }) {
  const router = useRouter()
  async function cancel() {
    if (!window.confirm('¿Cancelar esta reserva? Los cupos y las sillas retenidos quedarán disponibles para otros viajeros.')) return
    const result = await cancelarReserva(id)
    if (!result.success) toast.error(result.message)
    else { toast.success(result.message); router.refresh() }
  }
  return <div className="mt-3 flex flex-wrap gap-2">
    <Link href={`/mis-compras/reservas/${id}/pagar`} className={cn(buttonVariants({ size: 'sm' }))}>Pagar reserva</Link>
    <Button type="button" size="sm" variant="outline" onClick={cancel}>Cancelar reserva</Button>
  </div>
}
