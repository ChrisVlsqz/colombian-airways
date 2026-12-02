'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Panel } from '@/components/page-shell'

export type FlightListItemData = {
  id: number | string; code: string; origin: string; destination: string; image: string | null; date: string; time: string
  price: number; seats: number; promotion: boolean; tag?: string; href?: string
}

const PAGE_SIZE = 20

export function FlightList({ flights, showFilters = true }: { flights: FlightListItemData[]; showFilters?: boolean }) {
  const [code, setCode] = useState('')
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')
  const [page, setPage] = useState(1)
  const filtered = useMemo(() => flights.filter((flight) =>
    flight.code.toLocaleLowerCase().includes(code.trim().toLocaleLowerCase())
    && flight.origin.toLocaleLowerCase().includes(origin.trim().toLocaleLowerCase())
    && flight.destination.toLocaleLowerCase().includes(destination.trim().toLocaleLowerCase())
    && (!date || flight.date === date),
  ), [flights, code, origin, destination, date])
  useEffect(() => setPage(1), [flights])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visibleFlights = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const resetPage = () => setPage(1)

  return <div className="space-y-4">
    {showFilters && <form className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => event.preventDefault()}>
      <label className="flex flex-col gap-1 text-sm">Código<input value={code} onChange={(event) => { setCode(event.target.value); resetPage() }} placeholder="Código de vuelo" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Origen<input value={origin} onChange={(event) => { setOrigin(event.target.value); resetPage() }} placeholder="Cualquier ciudad" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Destino<input value={destination} onChange={(event) => { setDestination(event.target.value); resetPage() }} placeholder="Cualquier ciudad" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Fecha<input type="date" value={date} onChange={(event) => { setDate(event.target.value); resetPage() }} className="h-10 rounded-md border bg-background px-3" /></label>
    </form>}
    {!visibleFlights.length ? <Panel><p className="text-sm text-muted-foreground">No hay vuelos que coincidan con estos filtros.</p></Panel> : <div className="space-y-3">{visibleFlights.map((flight) => <Link key={flight.id} href={flight.href ?? `/vuelos/${flight.id}`} className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <Panel className="flex flex-col gap-4 overflow-hidden p-3 transition-colors group-hover:border-primary/50 sm:flex-row sm:items-center sm:p-4">
      <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:h-28 sm:w-44">{flight.image ? <img src={flight.image} alt={`Destino: ${flight.destination}`} className="size-full object-cover" /> : <div className="grid size-full place-items-center text-4xl font-semibold text-muted-foreground">{flight.destination.slice(0, 1)}</div>}</div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-medium text-muted-foreground">Vuelo {flight.code}</span>{flight.tag && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{flight.tag}</span>}{flight.promotion && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">Promoción</span>}</div>
        <h3 className="font-heading text-lg font-semibold group-hover:text-primary sm:text-xl">{flight.origin} <span aria-hidden="true">→</span> {flight.destination}</h3>
        <p className="text-sm text-muted-foreground">Salida: {new Date(`${flight.date}T${flight.time}`).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })} · {flight.seats} cupos disponibles</p>
      </div>
      <div className="flex items-center justify-between gap-4 border-t pt-3 sm:min-w-44 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0"><div className="text-left sm:text-right"><p className="text-xs text-muted-foreground">Desde</p><p className="font-semibold">COP {flight.price.toLocaleString('es-CO')}</p></div><span className="inline-flex items-center text-sm font-medium text-primary">Ver vuelo<ArrowRight className="ml-2 size-4" aria-hidden="true" /></span></div>
    </Panel>
  </Link>)}</div>}
    {filtered.length > PAGE_SIZE && <nav aria-label="Paginación de vuelos" className="flex items-center justify-between text-sm">
      {currentPage > 1 ? <button type="button" onClick={() => setPage(currentPage - 1)} className="rounded-md border px-4 py-2">Anterior</button> : <span />}
      <span>{filtered.length} vuelo(s) · página {currentPage} de {totalPages}</span>
      {currentPage < totalPages ? <button type="button" onClick={() => setPage(currentPage + 1)} className="rounded-md border px-4 py-2">Siguiente</button> : <span />}
    </nav>}
  </div>
}
