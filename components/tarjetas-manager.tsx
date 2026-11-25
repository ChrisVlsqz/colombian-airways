'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { guardarTarjeta, eliminarTarjeta } from '@/app/actions/finanzas'
import { Button } from '@/components/ui/button'

export type TarjetaCliente = { id: number; tipo: string; titular: string; ultimosCuatro: string; franquicia: string; mes: number; anio: number }

function anioDosDigitos(anio: number) { return String(anio % 100).padStart(2, '0') }

const fondosPorFranquicia: Record<string, string> = {
  VISA: 'from-blue-950 via-blue-900 to-blue-700',
  MASTERCARD: 'from-red-900 via-red-800 to-orange-600',
  AMEX: 'from-teal-950 via-teal-800 to-cyan-700',
  DISCOVER: 'from-slate-950 via-orange-900 to-orange-600',
  DINERS: 'from-slate-900 via-indigo-900 to-blue-700',
  JCB: 'from-emerald-950 via-slate-900 to-red-800',
  UNIONPAY: 'from-red-900 via-violet-900 to-blue-800',
  OTRA: 'from-slate-900 to-slate-700',
}

export function TarjetasManager({ tarjetas }: { tarjetas: TarjetaCliente[] }) {
  const [editar, setEditar] = useState<TarjetaCliente | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [pendiente, setPendiente] = useState(false)
  const [numerosVisibles, setNumerosVisibles] = useState<Record<number, boolean>>({})
  const [mesVencimiento, setMesVencimiento] = useState('')
  const [anioVencimiento, setAnioVencimiento] = useState('')
  const ref = useRef<HTMLFormElement>(null)
  const router = useRouter()

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPendiente(true)
    try {
      const result = await guardarTarjeta(new FormData(event.currentTarget))
      if (!result.success) { toast.error(result.message); return }
      toast.success(result.message)
      ref.current?.reset(); setEditar(null); setAbierto(false); router.refresh()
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
      {tarjetas.map((card) => <article key={card.id} className={`rounded-xl border bg-gradient-to-br ${fondosPorFranquicia[card.franquicia] ?? fondosPorFranquicia.OTRA} p-5 text-white shadow-sm`}>
        <p className="text-xs uppercase tracking-widest text-white/70">{card.franquicia} · {card.tipo === 'CREDITO' ? 'Crédito' : 'Débito'}</p>
        <div className="my-5 flex items-center gap-2">
          <p aria-live="polite" className="font-mono text-xl tracking-widest">{numerosVisibles[card.id] ? `•••• •••• •••• ${card.ultimosCuatro}` : '•••• •••• •••• ••••'}</p>
          <button type="button" onClick={() => setNumerosVisibles((current) => ({ ...current, [card.id]: !current[card.id] }))}
            aria-label={numerosVisibles[card.id] ? 'Ocultar los últimos cuatro dígitos' : 'Mostrar los últimos cuatro dígitos'}
            aria-pressed={Boolean(numerosVisibles[card.id])} className="rounded p-1 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            {numerosVisibles[card.id] ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          </button>
        </div>
        <p className="-mt-3 mb-4 text-xs text-white/70">Por seguridad, solo se conservan los últimos cuatro dígitos.</p>
        <p className="truncate text-sm font-medium uppercase">{card.titular}</p>
        <p className="mt-1 text-xs text-white/70">Vence {card.mes.toString().padStart(2, '0')}/{anioDosDigitos(card.anio)}</p>
        <div className="mt-4 flex gap-2"><Button type="button" size="sm" variant="secondary" onClick={() => { setEditar(card); setMesVencimiento(String(card.mes).padStart(2, '0')); setAnioVencimiento(anioDosDigitos(card.anio)); setAbierto(true) }}>Editar</Button><Button type="button" size="sm" variant="destructive" onClick={() => eliminar(card)}>Eliminar</Button></div>
      </article>)}
      {!tarjetas.length && <p className="text-sm text-muted-foreground">Aún no tienes tarjetas registradas.</p>}
    </div>
    {!abierto ? <Button type="button" onClick={() => { setEditar(null); setMesVencimiento(''); setAnioVencimiento(''); setAbierto(true) }}>Agregar tarjeta</Button> : <form ref={ref} onSubmit={guardar} className="grid gap-4 rounded-xl border p-5 sm:grid-cols-2">
      <h2 className="font-heading text-lg font-semibold sm:col-span-2">{editar ? 'Editar tarjeta' : 'Agregar tarjeta'}</h2>
      {editar && <input type="hidden" name="idTarjeta" value={editar.id} />}
      <label className="flex flex-col gap-1 text-sm font-medium">Tipo<select name="tipo" required defaultValue={editar?.tipo ?? 'CREDITO'} className="h-10 rounded-md border bg-background px-3"><option value="CREDITO">Crédito</option><option value="DEBITO">Débito</option></select></label>
      <label className="flex flex-col gap-1 text-sm font-medium">Titular<input name="titular" required minLength={2} maxLength={120} defaultValue={editar?.titular ?? ''} autoComplete="cc-name" className="h-10 rounded-md border bg-background px-3" /></label>
      {!editar && <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">Número de tarjeta<input name="numeroTarjeta" required minLength={13} maxLength={23} inputMode="numeric" autoComplete="cc-number" placeholder="Número de tarjeta" className="h-10 rounded-md border bg-background px-3" /><span className="text-xs text-muted-foreground">Se valida y tokeniza al enviar. No guardamos el número ni solicitamos CVV.</span></label>}
      <input type="hidden" name="vencimiento" value={mesVencimiento && anioVencimiento ? `${2000 + Number(anioVencimiento)}-${mesVencimiento}` : ''} />
      <label className="flex flex-col gap-1 text-sm font-medium">Mes (MM)<select name="mesVencimiento" required value={mesVencimiento} onChange={(e) => setMesVencimiento(e.target.value)} autoComplete="cc-exp-month" className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona mes</option>{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm font-medium">Año (AA)<select name="anioVencimiento" required value={anioVencimiento} onChange={(e) => setAnioVencimiento(e.target.value)} autoComplete="cc-exp-year" className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona año</option>{Array.from({ length: Math.min(10, 2099 - new Date().getFullYear()) + 1 }, (_, i) => String(new Date().getFullYear() + i).slice(-2)).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <div className="flex items-end gap-2"><Button type="submit" disabled={pendiente || !mesVencimiento || !anioVencimiento}>{pendiente ? 'Guardando…' : editar ? 'Guardar cambios' : 'Registrar tarjeta'}</Button><Button type="button" variant="outline" onClick={() => { setAbierto(false); setEditar(null) }}>Cancelar</Button></div>
    </form>}
  </div>
}
