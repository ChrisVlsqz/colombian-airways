'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { confirmarOActualizarSilla, reintegrarTiqueteCancelado, reubicarTiquete, type AccionTiquete } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'

export function OperacionesTiquete({ item }: { item: AccionTiquete }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [seat, setSeat] = useState<number | null>(null)
  const [flightId, setFlightId] = useState('')
  const [showMap, setShowMap] = useState(false)
  const [showFlights, setShowFlights] = useState(false)
  function report(result: { success: boolean; message: string }) { if (result.success) { toast.success(result.message); router.refresh() } else toast.error(result.message) }
  return <div className="flex flex-wrap gap-2">
    {item.checkinEligible && <a href={`/check-in?codigo=${encodeURIComponent(item.code)}`} className="rounded-md border px-3 py-2 text-sm">Hacer check-in</a>}
    {item.map && !item.checkedIn && item.flightState === 'PROGRAMADO' && <><Button type="button" variant="outline" size="sm" onClick={() => setShowMap((current) => !current)}>Cambiar o confirmar silla</Button>{showMap && <section className="basis-full space-y-3 rounded-lg border p-3"><div className="flex flex-wrap gap-3 text-xs"><span>🟢 Libre</span><span>🔴 Ocupada</span><span>🔵 Tu silla</span><span>🟣 Seleccionada</span></div><p className="text-sm">Vuelo {item.map.flight} · silla asignada {item.seat} · {item.className === 'PRIMERA' ? 'Primera clase' : 'Económica'}</p><div className="grid max-w-lg grid-cols-6 gap-2" aria-label="Mapa de sillas">{item.map.seats.map((choice) => <button type="button" key={choice.number} disabled={choice.status === 'OCUPADA'} aria-pressed={seat === choice.number} onClick={() => setSeat(choice.number)} className={`rounded-md border p-2 text-sm ${choice.status === 'OCUPADA' ? 'cursor-not-allowed bg-red-100 text-red-500' : choice.number === item.seat ? 'border-blue-600 bg-blue-100 text-blue-900' : seat === choice.number ? 'border-purple-600 bg-purple-100 text-purple-900' : 'bg-emerald-50 hover:bg-emerald-100'}`}>{choice.number}</button>)}</div><p className="text-xs text-muted-foreground">Un cambio permitido. Confirmar la silla asignada no cuenta como cambio.</p><div className="flex gap-2"><Button size="sm" disabled={pending} onClick={() => startTransition(async () => report(await confirmarOActualizarSilla(item.id, seat)))}>{seat && seat !== item.seat ? 'Confirmar cambio' : 'Confirmar silla asignada'}</Button><Button type="button" variant="ghost" size="sm" onClick={() => setShowMap(false)}>Cerrar</Button></div></section>}</>}
    {item.needsResolution && <><Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => startTransition(async () => report(await reintegrarTiqueteCancelado(item.id)))}>Reintegrar COP {item.refundAmount.toLocaleString('es-CO')}</Button>{item.alternatives.length > 0 && <Button type="button" size="sm" variant="outline" onClick={() => setShowFlights((current) => !current)}>Vuelos para reubicación</Button>}{showFlights && <form className="basis-full flex flex-wrap items-end gap-2" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!flightId) return; startTransition(async () => report(await reubicarTiquete(item.id, Number(flightId)))) }}><label className="flex min-w-60 flex-col gap-1 text-sm">Vuelo alternativo<select value={flightId} onChange={(event) => setFlightId(event.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Selecciona el mismo trayecto y clase</option>{item.alternatives.map((flight) => <option key={flight.id} value={flight.id}>{flight.codigo} · {flight.fecha} {flight.hora.slice(0,5)} · {flight.origen} → {flight.destino} · {flight.disponibles} cupos · COP {flight.tarifa.toLocaleString('es-CO')} ({flight.tarifa === item.refundAmount ? 'mismo valor' : `diferencia COP ${(flight.tarifa - item.refundAmount).toLocaleString('es-CO')}`})</option>)}</select></label><Button disabled={!flightId || pending}>Confirmar reubicación</Button></form>}</>}
  </div>
}
