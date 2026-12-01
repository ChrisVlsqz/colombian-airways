import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Panel } from '@/components/page-shell'

export type FlightListItemData = {
  id: number | string; code: string; origin: string; destination: string; image: string | null; date: string; time: string
  price: number; seats: number; promotion: boolean; tag?: string; href?: string
}

export function FlightList({ flights }: { flights: FlightListItemData[] }) {
  return <div className="space-y-3">{flights.map((flight) => <Link key={flight.id} href={flight.href ?? `/vuelos/${flight.id}`} className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <Panel className="flex flex-col gap-4 overflow-hidden p-3 transition-colors group-hover:border-primary/50 sm:flex-row sm:items-center sm:p-4">
      <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:h-28 sm:w-44">{flight.image ? <img src={flight.image} alt={`Destino: ${flight.destination}`} className="size-full object-cover" /> : <div className="grid size-full place-items-center text-4xl font-semibold text-muted-foreground">{flight.destination.slice(0, 1)}</div>}</div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-medium text-muted-foreground">Vuelo {flight.code}</span>{flight.tag && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{flight.tag}</span>}{flight.promotion && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">Promoción</span>}</div>
        <h3 className="font-heading text-lg font-semibold group-hover:text-primary sm:text-xl">{flight.origin} <span aria-hidden="true">→</span> {flight.destination}</h3>
        <p className="text-sm text-muted-foreground">Salida: {new Date(`${flight.date}T${flight.time}`).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })} · {flight.seats} cupos disponibles</p>
      </div>
      <div className="flex items-center justify-between gap-4 border-t pt-3 sm:min-w-44 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0"><div className="text-left sm:text-right"><p className="text-xs text-muted-foreground">Desde</p><p className="font-semibold">COP {flight.price.toLocaleString('es-CO')}</p></div><span className="inline-flex items-center text-sm font-medium text-primary">Ver vuelo<ArrowRight className="ml-2 size-4" aria-hidden="true" /></span></div>
    </Panel>
  </Link>)}</div>
}
