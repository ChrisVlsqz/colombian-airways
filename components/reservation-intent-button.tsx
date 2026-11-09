'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { crearIntencionReserva } from '@/app/actions/busqueda'
import { Button } from '@/components/ui/button'

export function ReservationIntentButton({ vueloId, clase, promocionId, label = 'Aprovechar promoción' }: { vueloId: number; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; promocionId: number | null; label?: string }) {
  const [pendiente, startTransition] = useTransition()
  return <Button type="button" disabled={pendiente} onClick={() => startTransition(async () => {
    const result = await crearIntencionReserva({ vueloId, clase, promocionId })
    if (!result.success || !result.redirectTo) { toast.error(result.message || 'No fue posible continuar.'); return }
    window.location.assign(result.redirectTo)
  })}>{pendiente ? 'Guardando selección…' : label}</Button>
}
