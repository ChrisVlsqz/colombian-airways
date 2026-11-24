'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { convertirReservaEnCompra } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'

type TarjetaPago = { id: number; franquicia: string; tipo: string; ultimosCuatro: string }
type TiqueteReserva = {
  codigo: string
  origen: string
  destino: string
  fechaSalida: string
  horaSalida: string
  tramo: string
  clase: string
  silla: number
  nombres: string
  apellidos: string
}

export function PagoReserva({
  reservaId,
  codigoReserva,
  valorTotal,
  saldo,
  tarjetas,
  tiquetes,
}: {
  reservaId: number
  codigoReserva: string
  valorTotal: number
  saldo: number
  tarjetas: TarjetaPago[]
  tiquetes: TiqueteReserva[]
}) {
  const router = useRouter()
  const [metodo, setMetodo] = useState<'SALDO' | 'TARJETA'>(saldo < valorTotal && tarjetas.length ? 'TARJETA' : 'SALDO')
  const [tarjetaId, setTarjetaId] = useState(String(tarjetas[0]?.id ?? ''))
  const [pendiente, setPendiente] = useState(false)
  const [error, setError] = useState('')
  const [confirmacion, setConfirmacion] = useState('')

  async function pagar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendiente || confirmacion) return
    const form = new FormData(event.currentTarget)
    form.set('reservaId', String(reservaId))
    form.set('metodo', metodo)
    form.set('tarjetaId', metodo === 'TARJETA' ? tarjetaId : '')
    setPendiente(true)
    setError('')
    try {
      const result = await convertirReservaEnCompra(form)
      if (!result.success) {
        setError(result.message)
        toast.error(result.message)
        return
      }
      setConfirmacion(result.message)
      toast.success(result.message)
    } catch {
      const message = 'No fue posible procesar el pago. La reserva se mantiene sin cambios.'
      setError(message)
      toast.error(message)
    } finally {
      setPendiente(false)
    }
  }

  return <AlertDialog open onOpenChange={(open) => { if (!open) router.push('/mis-compras-y-reservas') }}>
    <AlertDialogContent className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
      <AlertDialogHeader>
        <AlertDialogTitle>{confirmacion ? 'Pago confirmado' : `Pagar reserva ${codigoReserva}`}</AlertDialogTitle>
        <AlertDialogDescription>
          {confirmacion || 'Revisa el resumen, elige cómo pagar y confirma para convertir esta reserva en una compra.'}
        </AlertDialogDescription>
      </AlertDialogHeader>

      {confirmacion ? <div className="space-y-4">
        <p role="status" className="rounded-lg border border-emerald-600/30 bg-emerald-50 p-4 text-sm text-emerald-900">La reserva se pagó correctamente. Se conservaron los tiquetes y las sillas asignadas.</p>
        <AlertDialogFooter>
          <AlertDialogAction onClick={() => router.push('/mis-compras-y-reservas')}>Volver a mis compras y reservas</AlertDialogAction>
        </AlertDialogFooter>
      </div> : <>
        <section className="space-y-3 rounded-lg border bg-muted/30 p-4" aria-label="Resumen de la reserva">
          <div className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">Código de reserva</span><strong>{codigoReserva}</strong></div>
          <div className="space-y-2 border-t pt-3">
            {tiquetes.map((ticket, index) => <div key={`${ticket.codigo}-${ticket.silla}-${index}`} className="text-sm">
              <p className="font-medium">{ticket.codigo} · {ticket.tramo === 'REGRESO' ? 'Regreso' : 'Ida'}: {ticket.origen} → {ticket.destino}</p>
              <p className="text-muted-foreground">Salida {ticket.fechaSalida} {ticket.horaSalida.slice(0, 5)} · {ticket.nombres} {ticket.apellidos} · {ticket.clase} · silla {ticket.silla}</p>
            </div>)}
          </div>
          <div className="flex justify-between border-t pt-3 text-sm"><span className="text-muted-foreground">Sillas conservadas</span><strong>{tiquetes.map((ticket) => ticket.silla).join(', ') || '—'}</strong></div>
          <div className="flex justify-between border-t pt-3"><span className="font-semibold">Valor total</span><strong className="text-lg">COP {valorTotal.toLocaleString('es-CO')}</strong></div>
        </section>

        <form id="pagar-reserva-form" onSubmit={pagar} className="space-y-4">
          <input type="hidden" name="reservaId" value={reservaId} />
          <input type="hidden" name="tarjetaId" value={metodo === 'TARJETA' ? tarjetaId : ''} />
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">Medio de pago</legend>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${metodo === 'SALDO' ? 'border-primary bg-primary/[0.04]' : ''}`}>
              <input type="radio" name="metodo" value="SALDO" checked={metodo === 'SALDO'} onChange={() => setMetodo('SALDO')} />
              <span><strong className="block text-sm">Saldo disponible · COP {saldo.toLocaleString('es-CO')}</strong><span className="text-xs text-muted-foreground">{saldo < valorTotal ? 'El saldo no alcanza para pagar esta reserva.' : 'El pago se descontará de tu saldo.'}</span></span>
            </label>
            <label className={`flex items-center gap-3 rounded-lg border p-3 ${metodo === 'TARJETA' ? 'border-primary bg-primary/[0.04]' : ''} ${!tarjetas.length ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
              <input type="radio" name="metodo" value="TARJETA" checked={metodo === 'TARJETA'} onChange={() => setMetodo('TARJETA')} disabled={!tarjetas.length} />
              <span className="text-sm font-semibold">Tarjeta registrada</span>
            </label>
            {metodo === 'TARJETA' && tarjetas.length > 0 && <div className="ml-6 space-y-2">
              {tarjetas.map((card) => <label key={card.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${tarjetaId === String(card.id) ? 'border-primary bg-primary/[0.04]' : ''}`}>
                <input type="radio" name="tarjeta-eleccion" value={card.id} checked={tarjetaId === String(card.id)} onChange={() => setTarjetaId(String(card.id))} />
                <span className="text-sm">{card.franquicia} · {card.tipo === 'CREDITO' ? 'Crédito' : 'Débito'} •••• {card.ultimosCuatro}</span>
              </label>)}
            </div>}
            {!tarjetas.length && <p className="ml-6 text-xs text-muted-foreground">No tienes tarjetas registradas. Puedes pagar con saldo o agregar una en Gestión financiera.</p>}
          </fieldset>
          <label className="flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" name="terminos" required className="mt-0.5 accent-primary" />Acepto los términos y condiciones de compra, cancelación y reintegro.</label>
          {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        </form>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => router.push('/mis-compras-y-reservas')}>Volver</AlertDialogCancel>
          <Button type="submit" form="pagar-reserva-form" disabled={pendiente || (metodo === 'SALDO' && saldo < valorTotal) || (metodo === 'TARJETA' && (!tarjetas.length || !tarjetaId))}>
            {pendiente ? 'Procesando pago…' : 'Confirmar pago'}
          </Button>
        </AlertDialogFooter>
      </>}
    </AlertDialogContent>
  </AlertDialog>
}
