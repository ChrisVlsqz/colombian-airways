'use client'

import { Suspense, useEffect, useState, useTransition, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { obtenerTiquetesCheckin, completarCheckinCliente, type ResultadoTiqueteCheckin } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { PageShell, Panel } from '@/components/page-shell'

function CheckinFormInner({ tiquetesCliente = [] }: { tiquetesCliente: ResultadoTiqueteCheckin[] }) {
  const params = useSearchParams()
  const router = useRouter()
  const [code, setCode] = useState(params.get('codigo') ?? '')
  const [document, setDocument] = useState('')
  const [tickets, setTickets] = useState(tiquetesCliente)
  const [hasSearched, setHasSearched] = useState(false)
  const [selected, setSelected] = useState<number[]>([])
  const [confirmationOpen, setConfirmationOpen] = useState(false)
  const [confirmationCode, setConfirmationCode] = useState('')
  const [isSearching, startSearch] = useTransition()
  const [isConfirming, startConfirm] = useTransition()
  const pending = isSearching || isConfirming

  useEffect(() => {
    if (!hasSearched) setTickets(tiquetesCliente)
  }, [hasSearched, tiquetesCliente])

  function toggleTicket(ticket: ResultadoTiqueteCheckin, checked: boolean) {
    if (!checked) {
      setSelected((current) => current.filter((id) => id !== ticket.id))
      return
    }
    const selectedCode = tickets.find((item) => selected.includes(item.id))?.code
    if (selectedCode && selectedCode !== ticket.code) {
      toast.error('Confirma los tiquetes de una sola reserva en cada check-in.')
      return
    }
    setSelected((current) => current.includes(ticket.id) ? current : [...current, ticket.id])
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSelected([])
    startSearch(async () => {
      try {
        const found = await obtenerTiquetesCheckin({ codigo: code, documento: document })
        setTickets(found)
        setHasSearched(true)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'No fue posible buscar los tiquetes.')
      }
    })
  }

  function resetSearch() {
    setCode('')
    setDocument('')
    setTickets(tiquetesCliente)
    setHasSearched(false)
    setSelected([])
  }

  function checkin() {
    if (!selected.length) return
    setConfirmationCode('')
    setConfirmationOpen(true)
  }

  function confirmCheckin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedCode = confirmationCode.trim()
    if (!normalizedCode) {
      toast.error('Ingresa el número de reserva para confirmar el check-in.')
      return
    }
    startConfirm(async () => {
      const result = await completarCheckinCliente(normalizedCode, selected)
      if (!result.success) {
        toast.error(result.message)
        return
      }
      toast.success(result.message)
      for (const boarding of result.pasabordos ?? []) window.open(boarding.url, '_blank', 'noopener,noreferrer')
      const boardingById = new Map((result.pasabordos ?? []).map((boarding) => [boarding.id, boarding]))
      setTickets((current) => current.map((ticket) => {
        if (!selected.includes(ticket.id)) return ticket
        const boarding = boardingById.get(ticket.id)
        return { ...ticket, checkedIn: true, boardingToken: boarding?.token ?? ticket.boardingToken }
      }))
      setSelected([])
      setConfirmationCode('')
      setConfirmationOpen(false)
      router.refresh()
    })
  }

  return <PageShell titulo="Check-in" descripcion="Busca tus tiquetes por código de reserva o documento del viajero. Antes de confirmar, te pediremos el código de reserva." ancho="max-w-3xl">
    <Panel className="space-y-5">
      <div>
        <h2 className="font-semibold">Buscar y hacer check-in</h2>
        <p className="text-sm text-muted-foreground">Consulta tus tiquetes comprados usando uno de estos datos. Solo podrás seleccionar vuelos dentro de la ventana de check-in.</p>
      </div>

      <form onSubmit={search} className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">Código de reserva
          <Input autoComplete="off" autoCapitalize="characters" value={code} onChange={(event) => { setCode(event.target.value); setDocument(''); setSelected([]) }} maxLength={60} placeholder="SGTA-RSV-…"/>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">Documento del viajero
          <Input autoComplete="off" value={document} onChange={(event) => { setDocument(event.target.value); setCode(''); setSelected([]) }} maxLength={40} placeholder="Número de documento"/>
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={pending || (!code.trim() && !document.trim())}>{isSearching ? 'Buscando…' : 'Buscar tiquetes'}</Button>
          {(code || document || hasSearched) && <Button type="button" variant="outline" disabled={pending} onClick={resetSearch}>Limpiar búsqueda</Button>}
        </div>
      </form>

      <div className="space-y-3 border-t pt-4">
        <div>
          <h3 className="font-semibold">{hasSearched ? 'Resultados de búsqueda' : 'Tiquetes de tus compras'}</h3>
          <p className="text-sm text-muted-foreground">Selecciona los tiquetes de una misma reserva para continuar.</p>
        </div>
        {tickets.length ? <>
          <div className="space-y-2">
            {tickets.map((ticket) => <div key={ticket.id} className="rounded-md border p-3">
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1" disabled={ticket.checkedIn || !ticket.eligible || pending} checked={selected.includes(ticket.id)} onChange={(event) => toggleTicket(ticket, event.target.checked)}/>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium">{ticket.traveler} · {ticket.flight}</span>
                  <span className="mt-0.5 block text-muted-foreground">{ticket.origin} → {ticket.destination} · {ticket.departure} · {ticket.className} · silla {ticket.seat}</span>
                  <span className="mt-1 block text-xs font-medium">{ticket.checkedIn ? 'Check-in realizado' : ticket.eligible ? 'Disponible para check-in' : 'Fuera de la ventana de check-in'}</span>
                </span>
              </label>
              {ticket.checkedIn && ticket.boardingToken && <a className="ml-7 mt-2 inline-block text-sm text-primary underline" href={`/api/pasabordos/${ticket.id}?token=${encodeURIComponent(ticket.boardingToken)}`}>Descargar pasabordo PDF</a>}
            </div>)}
          </div>
          <Button disabled={!selected.length || pending} onClick={checkin}>Confirmar check-in{selected.length ? ` (${selected.length})` : ''}</Button>
        </> : <div className="rounded-md bg-muted/50 p-4 text-sm text-muted-foreground">{hasSearched ? 'No encontramos tiquetes comprados vigentes con esos datos.' : 'No encontramos tiquetes activos en tus compras. Busca por código de reserva o documento para consultar otros tiquetes de tu cuenta.'}</div>}
      </div>
    </Panel>

    <AlertDialog open={confirmationOpen} onOpenChange={(open) => { if (!pending) setConfirmationOpen(open) }}>
      <AlertDialogContent className="sm:max-w-md">
        <form onSubmit={confirmCheckin} className="space-y-4">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirma tu número de reserva</AlertDialogTitle>
            <AlertDialogDescription>Por seguridad, ingresa el código de la compra que contiene los tiquetes seleccionados. El check-in solo continuará si coincide.</AlertDialogDescription>
          </AlertDialogHeader>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Número de reserva
            <Input autoComplete="off" autoCapitalize="characters" maxLength={60} placeholder="SGTA-RSV-…" value={confirmationCode} onChange={(event) => setConfirmationCode(event.target.value)} required/>
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <Button type="submit" disabled={pending || !confirmationCode.trim()}>{isConfirming ? 'Confirmando…' : 'Confirmar check-in'}</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  </PageShell>
}

export function CheckinForm({ tiquetesCliente }: { tiquetesCliente: ResultadoTiqueteCheckin[] }) {
  return <Suspense fallback={<PageShell titulo="Check-in" descripcion="Cargando tus tiquetes…" ancho="max-w-3xl"><Panel>Cargando…</Panel></PageShell>}><CheckinFormInner tiquetesCliente={tiquetesCliente}/></Suspense>
}
