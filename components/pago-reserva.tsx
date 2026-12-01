'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { convertirReservaEnCompra } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'
import { TarjetaVisual } from '@/components/tarjeta-visual'
import { CvvInput } from '@/components/cvv-input'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { detectarFranquicia } from '@/lib/finanzas/franquicias'
import Link from 'next/link'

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
  const [metodo, setMetodo] = useState<'SALDO' | 'TARJETA' | 'NUEVA_TARJETA'>(saldo < valorTotal && tarjetas.length ? 'TARJETA' : 'SALDO')
  const [tarjetaId, setTarjetaId] = useState(String(tarjetas[0]?.id ?? ''))
  const tarjetaSeleccionada = tarjetas.find((card) => String(card.id) === tarjetaId)
  const [cuotasGuardada, setCuotasGuardada] = useState('1')
  const [numeroNuevo, setNumeroNuevo] = useState('')
  const [titularNuevo, setTitularNuevo] = useState('')
  const [tipoTarjetaNuevo, setTipoTarjetaNuevo] = useState<'CREDITO' | 'DEBITO'>('CREDITO')
  const [mesVencimientoNuevo, setMesVencimientoNuevo] = useState('')
  const [anioVencimientoNuevo, setAnioVencimientoNuevo] = useState('')
  const vencimientoNuevo = mesVencimientoNuevo && anioVencimientoNuevo
    ? `${2000 + Number(anioVencimientoNuevo)}-${mesVencimientoNuevo}`
    : ''
  const [pendiente, setPendiente] = useState(false)
  const [error, setError] = useState('')

  async function pagar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendiente) return
    const form = new FormData(event.currentTarget)
    form.set('reservaId', String(reservaId))
    form.set('metodo', metodo)
    form.set('tarjetaId', metodo === 'TARJETA' ? tarjetaId : '')
    if (metodo === 'TARJETA' && tarjetaSeleccionada?.tipo === 'CREDITO') form.set('cuotas', cuotasGuardada)
    if (metodo === 'NUEVA_TARJETA') { form.set('vencimiento', vencimientoNuevo); form.set('tipoTarjeta', tipoTarjetaNuevo); if (tipoTarjetaNuevo === 'DEBITO') form.set('cuotas', '1') }
    setPendiente(true)
    setError('')
    try {
      const result = await convertirReservaEnCompra(form)
      if (!result.success) {
        setError(result.message)
        toast.error(result.message)
        return
      }
      toast.success(result.message)
      if (result.reservaId) {
        router.replace(`/pasarela-pago/confirmacion?reservaId=${result.reservaId}`)
        return
      }
      setError('El pago se procesó, pero no pudimos abrir su confirmación. Revisa Mis reservas.')
    } catch {
      const message = 'No fue posible procesar el pago. La reserva se mantiene sin cambios.'
      setError(message)
      toast.error(message)
    } finally {
      setPendiente(false)
    }
  }

  return <div className="mx-auto max-w-3xl space-y-5">
      <PurchaseStepper current={4} />
        <h2 className="font-heading text-2xl font-semibold">Pagar reserva {codigoReserva}</h2><p className="text-sm text-muted-foreground">Elige cómo pagar. Tus asientos se conservan mientras la reserva esté vigente.</p>
        <section className="space-y-3 rounded-lg border bg-muted/30 p-4" aria-label="Resumen de la reserva">
          <div className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">Código de reserva</span><strong>{codigoReserva}</strong></div>
          <div className="space-y-2 border-t pt-3">
            {tiquetes.map((ticket, index) => <div key={`${ticket.codigo}-${ticket.silla}-${index}`} className="text-sm">
              <p className="font-medium">{ticket.codigo} · {ticket.tramo === 'REGRESO' ? 'Regreso' : 'Ida'}: {ticket.origen} → {ticket.destino}</p>
              <p className="text-muted-foreground">Salida {ticket.fechaSalida} {ticket.horaSalida.slice(0, 5)} · {ticket.nombres} {ticket.apellidos} · {ticket.clase} · silla asignada: {ticket.silla}</p>
            </div>)}
          </div>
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
            <label className={`flex items-center gap-3 rounded-lg border p-3 ${metodo === 'NUEVA_TARJETA' ? 'border-primary bg-primary/[0.04]' : ''}`}><input type="radio" name="medio" value="NUEVA_TARJETA" checked={metodo==='NUEVA_TARJETA'} onChange={()=>setMetodo('NUEVA_TARJETA')}/><span className="text-sm font-semibold">Pagar con otra tarjeta</span></label>
            {metodo === 'TARJETA' && tarjetas.length > 0 && <div className="ml-6 space-y-2">
              {tarjetas.map((card) => <label key={card.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${tarjetaId === String(card.id) ? 'border-primary bg-primary/[0.04]' : ''}`}>
                <input type="radio" name="tarjeta-eleccion" value={card.id} checked={tarjetaId === String(card.id)} onChange={() => setTarjetaId(String(card.id))} />
                <span className="text-sm">{card.franquicia} · {card.tipo === 'CREDITO' ? 'Crédito' : 'Débito'} •••• {card.ultimosCuatro}</span>
              </label>)}
              <div className="grid max-w-xl gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm font-medium">CVV de la tarjeta<CvvInput/><span className="text-xs font-normal text-muted-foreground">Verificación simulada; no guardamos este código.</span></label>
                {tarjetaSeleccionada?.tipo === 'CREDITO' && <label className="flex flex-col gap-1 text-sm font-medium">Cuotas<select name="cuotas" value={cuotasGuardada} onChange={(event) => setCuotasGuardada(event.target.value)} className="h-10 rounded-md border bg-background px-3">{Array.from({length:36},(_,i)=><option key={i+1} value={i+1}>{i+1} cuota(s)</option>)}</select></label>}
              </div>
            </div>}
            {!tarjetas.length && <p className="ml-6 text-xs text-muted-foreground">No tienes tarjetas registradas. Puedes pagar con saldo o agregar una en Gestión financiera.</p>}
          </fieldset>
          {metodo==='NUEVA_TARJETA' && <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><TarjetaVisual franquicia={detectarFranquicia(numeroNuevo.replace(/\D/g,''))} titular={titularNuevo} numero={numeroNuevo ? `•••• •••• •••• ${numeroNuevo.slice(-4)}` : ''} mes={mesVencimientoNuevo} anio={anioVencimientoNuevo}/></div>
            <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">Nombre completo del titular<input name="titular" required maxLength={120} autoComplete="cc-name" value={titularNuevo} onChange={e=>setTitularNuevo(e.target.value)} className="h-10 rounded-md border bg-background px-3"/></label>
            <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">Número de tarjeta<input name="numeroTarjeta" type="text" required minLength={13} maxLength={19} pattern="[0-9]{13,19}" inputMode="numeric" autoComplete="cc-number" value={numeroNuevo} onChange={e=>setNumeroNuevo(e.target.value.replace(/\D/g,'').slice(0,19))} className="h-10 rounded-md border bg-background px-3"/></label>
            <label className="flex flex-col gap-1 text-sm font-medium">Mes (MM)<select required autoComplete="cc-exp-month" value={mesVencimientoNuevo} onChange={e=>setMesVencimientoNuevo(e.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona mes</option>{Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(mes=><option key={mes} value={mes}>{mes}</option>)}</select></label>
            <label className="flex flex-col gap-1 text-sm font-medium">Año (AA)<select required autoComplete="cc-exp-year" value={anioVencimientoNuevo} onChange={e=>setAnioVencimientoNuevo(e.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona año</option>{Array.from({length:Math.min(10,2099-new Date().getFullYear())+1},(_,i)=>String(new Date().getFullYear()+i).slice(-2)).map(anio=><option key={anio} value={anio}>{anio}</option>)}</select></label>
            <label className="flex flex-col gap-1 text-sm font-medium">CVV<CvvInput/></label>
            <label className="flex flex-col gap-1 text-sm font-medium">Tipo<select name="tipoTarjeta" value={tipoTarjetaNuevo} onChange={(e) => setTipoTarjetaNuevo(e.target.value as 'CREDITO' | 'DEBITO')} className="h-10 rounded-md border bg-background px-3"><option value="CREDITO">Crédito</option><option value="DEBITO">Débito</option></select></label>
            {tipoTarjetaNuevo === 'CREDITO' && <label className="flex flex-col gap-1 text-sm font-medium">Cuotas<select name="cuotas" className="h-10 rounded-md border bg-background px-3">{Array.from({length:36},(_,i)=><option key={i+1} value={i+1}>{i+1} cuota(s)</option>)}</select></label>}
            <p className="text-xs text-muted-foreground sm:col-span-2">Los datos se usan para procesar este pago. No se guardan el número completo ni el CVV.</p>
          </div>}
          <label className="flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" name="terminos" required className="mt-0.5 accent-primary" />Acepto los términos y condiciones de compra, cancelación y reintegro.</label>
          {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        </form>
        <div className="flex flex-wrap justify-end gap-3"><Link href="/mis-reservas" className="rounded-md border px-4 py-2 text-sm">Volver a Mis reservas</Link>
          <Button type="submit" form="pagar-reserva-form" disabled={pendiente || (metodo === 'SALDO' && saldo < valorTotal) || (metodo === 'TARJETA' && (!tarjetas.length || !tarjetaId))}>
            {pendiente ? 'Procesando pago…' : 'Confirmar pago'}
          </Button>
        </div>
    </div>
}
