'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { recargarSaldo } from '@/app/actions/finanzas'
import type { TarjetaCliente } from '@/components/tarjetas-manager'
import { Button } from '@/components/ui/button'

export function SaldoRecargaForm({ tarjetas }: { tarjetas: TarjetaCliente[] }) {
  const [pendiente, setPendiente] = useState(false)
  const router = useRouter()
  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setPendiente(true)
    let recargaConfirmada = false
    try {
      const result = await recargarSaldo(data)
      if (!result.success) { toast.error(result.message); return }
      recargaConfirmada = true
      toast.success(result.message)
      form.reset()
      router.refresh()
    } catch (error) {
      if (recargaConfirmada) {
        console.error('La recarga se confirmó, pero no se pudo actualizar la vista.', error)
      } else {
        toast.error('La recarga fue rechazada; el saldo no cambió.')
      }
    }
    finally { setPendiente(false) }
  }
  return <form onSubmit={enviar} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
    <label className="flex flex-col gap-1 text-sm font-medium">Monto a recargar (COP)<input name="valor" type="number" min="1" max="100000000" step="1" required className="h-10 rounded-md border bg-background px-3" /></label>
    <label className="flex flex-col gap-1 text-sm font-medium">Tarjeta<select name="tarjetaId" required className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona tarjeta</option>{tarjetas.map(card => <option key={card.id} value={card.id}>{card.franquicia} · {card.tipo === 'CREDITO' ? 'Crédito' : 'Débito'} · •••• {card.ultimosCuatro} · {card.titular}</option>)}</select></label>
    <Button type="submit" disabled={pendiente || !tarjetas.length}>{pendiente ? 'Procesando…' : 'Agregar saldo'}</Button>
    <p className="text-xs text-muted-foreground sm:col-span-3">El banco simulado aprueba las tarjetas vigentes; las terminadas en 0000 se usan para probar un rechazo seguro.</p>
  </form>
}
