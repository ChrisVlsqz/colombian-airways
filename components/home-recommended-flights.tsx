import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { Panel } from '@/components/page-shell'
import { FlightList, type FlightListItemData } from '@/components/flight-list'
import { cn } from '@/lib/utils'

export type HomeRecommendedFlight = {
  id: number
  code: string
  origin: string
  destination: string
  destinationImage: string | null
  date: string
  time: string
  arrivalDate: string
  arrivalTime: string
  duration: number
  zoneOrigin: string
  zoneDestination: string
  seatsFirst: number
  seatsEconomy: number
  priceFirst: number
  priceEconomy: number
  promotions: { id: number; className: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; title: string; price: number; seats: number }[]
}

export function HomeRecommendedFlights({ flights, cliente = false }: { flights: HomeRecommendedFlight[]; cliente?: boolean }) {
  const items: FlightListItemData[] = flights.slice(0, 4).map((flight) => {
    const economyPromo = flight.promotions.find((promo) => promo.className === 'CLASE_ECONOMICA' && promo.seats > 0)
    const firstPromo = flight.promotions.find((promo) => promo.className === 'PRIMERA_CLASE' && promo.seats > 0)
    const prices = [flight.seatsEconomy > 0 ? economyPromo?.price ?? flight.priceEconomy : undefined, flight.seatsFirst > 0 ? firstPromo?.price ?? flight.priceFirst : undefined].filter((value): value is number => value !== undefined)
    return { id: flight.id, code: flight.code, origin: flight.origin, destination: flight.destination, image: flight.destinationImage, date: flight.date, time: flight.time, price: Math.min(...prices), seats: flight.seatsFirst + flight.seatsEconomy, promotion: flight.promotions.length > 0 }
  })
  return <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12" aria-labelledby="vuelos-recomendados-inicio">
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary">Inspírate para tu próximo viaje</p>
        <h2 id="vuelos-recomendados-inicio" className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">{cliente ? 'Vuelos recomendados para ti' : 'Vuelos recomendados'}</h2>
        <p className="mt-2 text-sm text-muted-foreground">Vuelos próximos con cupos disponibles y promociones vigentes.</p>
      </div>
      {cliente && <Link href="/recomendados" className={cn(buttonVariants({ variant: 'outline' }), 'w-fit')}>Ir a recomendados para ti<ArrowRight className="ml-2 size-4" aria-hidden="true" /></Link>}
    </div>
    {flights.length ? <FlightList flights={items} /> : <Panel className="text-center"><h3 className="font-semibold">No hay vuelos recomendados disponibles</h3><p className="mt-1 text-sm text-muted-foreground">Vuelve pronto o busca vuelos para otras fechas.</p><Link className="mt-3 inline-block text-primary underline" href="/vuelos">Buscar vuelos</Link></Panel>}
  </section>
}
