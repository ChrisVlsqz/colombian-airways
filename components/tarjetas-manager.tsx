'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { guardarTarjeta, eliminarTarjeta } from '@/app/actions/finanzas'
import { Button } from '@/components/ui/button'
import { TarjetaVisual } from '@/components/tarjeta-visual'
import { CvvInput } from '@/components/cvv-input'
import { detectarFranquicia } from '@/lib/finanzas/franquicias'

export type TarjetaCliente = { id: number; tipo: string; titular: string; ultimosCuatro: string; franquicia: string; mes: number; anio: number }

function anioDosDigitos(anio: number) { return String(anio % 100).padStart(2, '0') }


export function TarjetasManager({ tarjetas }: { tarjetas: TarjetaCliente[] }) {
  const [abierto, setAbierto] = useState(false)
  const [pendiente, setPendiente] = useState(false)
  const [mesVencimiento, setMesVencimiento] = useState('')
  const [anioVencimiento, setAnioVencimiento] = useState('')
  const [titularNuevo, setTitularNuevo] = useState('')
  const [numeroNuevo, setNumeroNuevo] = useState('')
  const ref = useRef<HTMLFormElement>(null)
  const router = useRouter()

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPendiente(true)
    try {
      const result = await guardarTarjeta(new FormData(event.currentTarget))
      if (!result.success) { toast.error(result.message); return }
      toast.success(result.message)
      ref.current?.reset(); setMesVencimiento(''); setAnioVencimiento(''); setTitularNuevo(''); setNumeroNuevo(''); setAbierto(false); router.refresh()
    } catch { toast.error('No fue posible guardar la tarjeta.') }
    finally { setPendiente(false) }
  }

  async function eliminar(card: TarjetaCliente) {
    if (!window.confirm(`¿Eliminar la tarjeta terminada en ${card.ultimosCuatro}?`)) return
    try {
      const result = await eliminarTarjeta(card.id)
      if (result.success) { toast.success(result.message); router.refresh() }
      else toast.error(result.message)
    } catch { toast.error('No fue posible eliminar la tarjeta.') }
  }

  return <div className="space-y-6">
    <div className="grid gap-3 sm:grid-cols-2">
      {tarjetas.map((card) => <article key={card.id} className="space-y-3">
        <TarjetaVisual franquicia={card.franquicia} titular={card.titular} numero={`•••• •••• •••• ${card.ultimosCuatro}`} mes={String(card.mes).padStart(2,'0')} anio={anioDosDigitos(card.anio)} />
        <div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{card.tipo === 'CREDITO' ? 'Crédito' : 'Débito'} · Solo se almacenan los últimos cuatro dígitos.</p><Button type="button" size="sm" variant="destructive" onClick={() => eliminar(card)}>Eliminar</Button></div>
      </article>)}
      {!tarjetas.length && <p className="text-sm text-muted-foreground">Aún no tienes tarjetas registradas.</p>}
    </div>
    {!abierto ? <Button type="button" onClick={() => { setMesVencimiento(''); setAnioVencimiento(''); setTitularNuevo(''); setNumeroNuevo(''); setAbierto(true) }}>Agregar tarjeta</Button> : <form ref={ref} onSubmit={guardar} className="grid gap-4 rounded-xl border p-5 sm:grid-cols-2">
      <h2 className="font-heading text-lg font-semibold sm:col-span-2">Agregar tarjeta</h2>
      <div className="sm:col-span-2"><TarjetaVisual franquicia={detectarFranquicia(numeroNuevo)} titular={titularNuevo} numero={numeroNuevo ? `•••• •••• •••• ${numeroNuevo.slice(-4)}` : ''} mes={mesVencimiento} anio={anioVencimiento}/></div>
      <label className="flex flex-col gap-1 text-sm font-medium">Tipo<select name="tipo" required defaultValue="CREDITO" className="h-10 rounded-md border bg-background px-3"><option value="CREDITO">Crédito</option><option value="DEBITO">Débito</option></select></label>
      <label className="flex flex-col gap-1 text-sm font-medium">Titular<input name="titular" required minLength={2} maxLength={120} autoComplete="cc-name" value={titularNuevo} onChange={(event) => setTitularNuevo(event.target.value)} className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">Número de tarjeta<input name="numeroTarjeta" type="text" required minLength={13} maxLength={19} pattern="[0-9]{13,19}" inputMode="numeric" autoComplete="cc-number" placeholder="Solo números" value={numeroNuevo} onChange={(event) => setNumeroNuevo(event.target.value.replace(/\D/g, '').slice(0, 19))} className="h-10 rounded-md border bg-background px-3" /><span className="text-xs text-muted-foreground">Se valida y tokeniza al enviar. No guardamos el número completo.</span></label>
      <input type="hidden" name="vencimiento" value={mesVencimiento && anioVencimiento ? `${2000 + Number(anioVencimiento)}-${mesVencimiento}` : ''} />
      <label className="flex flex-col gap-1 text-sm font-medium">Mes (MM)<select name="mesVencimiento" required value={mesVencimiento} onChange={(e) => setMesVencimiento(e.target.value)} autoComplete="cc-exp-month" className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona mes</option>{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm font-medium">Año (AA)<select name="anioVencimiento" required value={anioVencimiento} onChange={(e) => setAnioVencimiento(e.target.value)} autoComplete="cc-exp-year" className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona año</option>{Array.from({ length: Math.min(10, 2099 - new Date().getFullYear()) + 1 }, (_, i) => String(new Date().getFullYear() + i).slice(-2)).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm font-medium">CVV (no se guarda)<CvvInput/><span className="text-xs text-muted-foreground">Se solicita solo para validar la tarjeta.</span></label>
      <div className="flex items-end gap-2"><Button type="submit" disabled={pendiente || !mesVencimiento || !anioVencimiento}>{pendiente ? 'Guardando…' : 'Registrar tarjeta'}</Button><Button type="button" variant="outline" onClick={() => setAbierto(false)}>Cancelar</Button></div>
    </form>}
  </div>
}
