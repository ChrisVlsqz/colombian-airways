'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { finalizarCompra } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'

type Tarjeta = { id: number; ultimosCuatro: string; tipo: string; franquicia: string }
type ItemCarrito = { code: string; className: string; passenger: string; tramo: string }

function dinero(valor: number) {
  return `COP ${valor.toLocaleString('es-CO')}`
}

export function CarritoCheckout({
  expiresAt,
  tarjetas,
  items,
  saldo,
}: {
  expiresAt: string
  tarjetas: Tarjeta[]
  items: ItemCarrito[]
  saldo: number
}) {
  const router = useRouter()
  const [seconds, setSeconds] = useState(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)))
  const [opcion, setOpcion] = useState('SALDO')
  const [pendiente, setPendiente] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])

  async function submit(form: FormData) {
    if (pendiente) return
    if (seconds <= 0) {
      toast.error('La retención venció. Vuelve a seleccionar tus tiquetes.')
      router.refresh()
      return
    }
    setPendiente(true)
    try {
      form.set('metodo', opcion === 'SALDO' ? 'SALDO' : 'TARJETA')
      form.set('tarjetaId', opcion.startsWith('TARJETA:') ? opcion.slice('TARJETA:'.length) : '')
      const result = await finalizarCompra(form)
      if (!result.success) {
        toast.error(result.message)
        return
      }
      toast.success(result.message)
      router.push(`/carrito/confirmacion?codigo=${encodeURIComponent(result.codigo ?? '')}`)
      router.refresh()
    } catch {
      toast.error('No fue posible completar el pago. Revisa tu carrito e inténtalo de nuevo.')
    } finally {
      setPendiente(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-amber-50 p-4 text-amber-950">
        Tiempo restante para completar la compra:{' '}
        <strong aria-live="polite">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</strong>
      </div>
      <ul className="space-y-2" aria-label="Tiquetes en el carrito">
        {items.map((item, index) => (
          <li key={`${item.code}-${item.passenger}-${item.tramo}-${index}`} className="rounded-md border p-3 text-sm">
            <span className="font-semibold">{item.code}</span> · {item.tramo === 'IDA' ? 'Ida' : 'Regreso'} · {item.className === 'PRIMERA' ? 'Primera clase' : 'Económica'} · {item.passenger}
          </li>
        ))}
      </ul>

      <form action={submit} className="space-y-5">
        <fieldset className="space-y-3">
          <legend className="mb-3 font-semibold">Medio de pago</legend>
          <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${opcion === 'SALDO' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
            <input type="radio" name="opcionPago" value="SALDO" checked={opcion === 'SALDO'} onChange={() => setOpcion('SALDO')} className="mt-1 accent-primary" />
            <span><span className="block font-medium">Saldo disponible ({dinero(saldo)})</span><span className="mt-1 block text-sm text-muted-foreground">Se descontará de tu billetera al confirmar.</span></span>
          </label>
          {tarjetas.map((card) => {
            const value = `TARJETA:${card.id}`
            return (
              <label key={card.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${opcion === value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
                <input type="radio" name="opcionPago" value={value} checked={opcion === value} onChange={() => setOpcion(value)} className="mt-1 accent-primary" />
                <span className="font-medium">{card.franquicia} · Tarjeta {card.tipo === 'CREDITO' ? 'Crédito' : 'Débito'} •••• {card.ultimosCuatro}</span>
              </label>
            )
          })}
          {!tarjetas.length && <p className="text-sm text-muted-foreground">No tienes tarjetas registradas. Puedes agregar saldo con una tarjeta desde <Link className="text-primary underline" href="/gestion-financiera/saldo">Gestión financiera</Link>.</p>}
        </fieldset>

        <label className="flex items-start gap-2 text-sm">
          <input name="terminos" type="checkbox" required className="mt-1 accent-primary" />
          <span>Acepto los términos y condiciones de compra, cancelación y reintegro.</span>
        </label>
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="submit" disabled={seconds <= 0 || pendiente}>{pendiente ? 'Procesando pago…' : 'Confirmar pago'}</Button>
        </div>
      </form>
    </div>
  )
}
