'use client'

import { Suspense, useState, useTransition, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { obtenerTiquetesCheckin, completarCheckin, completarCheckinCliente, type ResultadoTiqueteCheckin } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'
import { PageShell, Panel } from '@/components/page-shell'

function CheckinFormInner({ cliente, tiquetesCliente = [] }: { cliente: boolean; tiquetesCliente: ResultadoTiqueteCheckin[] }) {
  const params = useSearchParams()
  const router = useRouter()
  const [code, setCode] = useState(params.get('codigo') ?? '')
  const [document, setDocument] = useState('')
  const [tickets, setTickets] = useState(tiquetesCliente)
  const [selected, setSelected] = useState<number[]>([])
  const [pending, startTransition] = useTransition()

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      try {
        const found = await obtenerTiquetesCheckin({ codigo: code, documento: document })
        setTickets(found)
        setSelected(found.filter((ticket) => !ticket.checkedIn).map((ticket) => ticket.id))
        if (!found.length) toast.error('No encontramos tiquetes comprados vigentes con esos datos. Comprueba el código o documento.')
      } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible buscar los tiquetes.') }
    })
  }

  function checkin() {
    startTransition(async () => {
      const result = cliente && tiquetesCliente.length > 0 && tickets.every((ticket) => tiquetesCliente.some((mine) => mine.id === ticket.id))
        ? await completarCheckinCliente(selected)
        : await completarCheckin(code, document, selected)
      if (!result.success) { toast.error(result.message); return }
      toast.success(result.message)
      for (const boarding of result.pasabordos ?? []) window.open(boarding.url, '_blank', 'noopener,noreferrer')
      setTickets((current) => current.map((ticket) => selected.includes(ticket.id) ? { ...ticket, checkedIn: true } : ticket))
      setSelected([])
      router.refresh()
    })
  }

  return <PageShell titulo="Check-in" descripcion="Busca tu compra con el código de reserva o documento del viajero y confirma cada tiquete." ancho="max-w-3xl">
    {cliente && <Panel className="mb-4 space-y-2"><h2 className="font-semibold">Compras de tu cuenta</h2>{tiquetesCliente.length ? <div className="space-y-2">{tiquetesCliente.map((ticket) => <div key={ticket.id} className="rounded-md border p-3"><label className="flex items-start gap-3"><input type="checkbox" disabled={ticket.checkedIn || !ticket.eligible} checked={selected.includes(ticket.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, ticket.id] : current.filter((id) => id !== ticket.id))}/><span className="text-sm">{ticket.traveler} · {ticket.flight} · {ticket.origin} → {ticket.destination} · silla {ticket.seat}{ticket.checkedIn ? ' · Check-in realizado' : ticket.eligible ? '' : ' · Fuera de la ventana de check-in'}</span></label>{ticket.checkedIn && ticket.boardingToken && <a className="ml-7 mt-1 inline-block text-sm text-primary underline" href={`/api/pasabordos/${ticket.id}?token=${encodeURIComponent(ticket.boardingToken)}`}>Descargar pasabordo PDF</a>}</div>)}</div> : <p className="text-sm text-muted-foreground">No encontramos tiquetes activos en tus compras.</p>}<Button disabled={!selected.length || pending} onClick={checkin}>Confirmar check-in seleccionado</Button></Panel>}
    <Panel className="space-y-4"><div><h2 className="font-semibold">Check-in rápido</h2><p className="text-sm text-muted-foreground">Solo se muestran vuelos comprados, programados y dentro de su ventana de check-in.</p></div>
      <form onSubmit={search} className="grid gap-3 sm:grid-cols-2"><label className="flex flex-col gap-1 text-sm">Código de reserva<input value={code} onChange={(event) => { setCode(event.target.value); setDocument('') }} maxLength={60} placeholder="SGTA-CMP-…" className="h-10 rounded-md border bg-background px-3"/></label><label className="flex flex-col gap-1 text-sm">Documento del viajero<input value={document} onChange={(event) => { setDocument(event.target.value); setCode('') }} maxLength={40} placeholder="Número de documento" className="h-10 rounded-md border bg-background px-3"/></label><Button disabled={pending || (!code.trim() && !document.trim())} className="sm:col-span-2">{pending ? 'Buscando…' : 'Buscar tiquetes'}</Button></form>
      {tickets.length > 0 && <div className="space-y-2"><h3 className="text-sm font-semibold">Tiquetes encontrados</h3>{tickets.map((ticket) => <div key={ticket.id} className="rounded-md border p-3"><label className="flex items-start gap-3"><input type="checkbox" disabled={ticket.checkedIn || !ticket.eligible} checked={selected.includes(ticket.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, ticket.id] : current.filter((id) => id !== ticket.id))}/><span className="text-sm">{ticket.traveler} · {ticket.flight} · {ticket.origin} → {ticket.destination} · {ticket.departure} · {ticket.className} · silla {ticket.seat}{ticket.checkedIn ? ' · Check-in realizado' : ticket.eligible ? '' : ' · Check-in fuera de ventana'}</span></label>{ticket.checkedIn && ticket.boardingToken && <a href={`/api/pasabordos/${ticket.id}?token=${encodeURIComponent(ticket.boardingToken)}`} className="ml-7 mt-1 inline-block text-sm text-primary underline">Descargar pasabordo PDF</a>}</div>)}<Button disabled={!selected.length || pending} onClick={checkin}>Confirmar check-in</Button></div>}
    </Panel>
  </PageShell>
}

export function CheckinForm({ cliente, tiquetesCliente }: { cliente: boolean; tiquetesCliente: ResultadoTiqueteCheckin[] }) {
  return <Suspense fallback={<PageShell titulo="Check-in" descripcion="Cargando tus tiquetes…" ancho="max-w-3xl"><Panel>Cargando…</Panel></PageShell>}><CheckinFormInner cliente={cliente} tiquetesCliente={tiquetesCliente}/></Suspense>
}
