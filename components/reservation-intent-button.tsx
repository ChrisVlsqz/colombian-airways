'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { crearIntencionReserva } from '@/app/actions/busqueda'
import { Button } from '@/components/ui/button'

export function ReservationIntentButton({ vueloId, vueloIds, clase, promocionId, accion = 'RESERVAR', label = 'Reservar' }: { vueloId: number; vueloIds?: number[]; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; promocionId: number | null; accion?: 'RESERVAR' | 'COMPRAR'; label?: string }) {
  const [pendiente, startTransition] = useTransition()
  return <Button type="button" disabled={pendiente} onClick={() => startTransition(async () => {
    const result = await crearIntencionReserva({ vueloId, vueloIds, clase, promocionId, accion })
    if (!result.success || !result.redirectTo) { toast.error(result.message || 'No fue posible continuar.'); return }
    window.location.assign(result.redirectTo)
  })}>{pendiente ? 'Guardando selección…' : label}</Button>
}
