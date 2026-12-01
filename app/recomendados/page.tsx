import Link from 'next/link'
import { PageShell, Panel } from '@/components/page-shell'
import { FlightList, type FlightListItemData } from '@/components/flight-list'
import { obtenerRecomendaciones } from '@/app/actions/reservas'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Recomendados para ti' }

export default async function RecomendadosPage() {
  await requerirUsuario(['cliente'])
  const result = await obtenerRecomendaciones()
  return <PageShell titulo="Recomendados para ti" descripcion={result.personalized ? 'Vuelos con cupos en rutas que has buscado o comprado con más frecuencia.' : 'Aún no tenemos suficientes búsquedas o compras para personalizar tus recomendaciones.'} ancho="max-w-6xl">
    {result.flights.length ? <FlightList flights={result.flights.map((flight): FlightListItemData => {
      const prices = [flight.seatsEconomy > 0 ? flight.promotions.find((promo) => promo.className === 'CLASE_ECONOMICA' && promo.seats > 0)?.price ?? flight.priceEconomy : undefined, flight.seatsFirst > 0 ? flight.promotions.find((promo) => promo.className === 'PRIMERA_CLASE' && promo.seats > 0)?.price ?? flight.priceFirst : undefined].filter((price): price is number => price !== undefined)
      return { id: flight.id, code: flight.code, origin: flight.origin, destination: flight.destination, image: flight.destinationImage, date: flight.date, time: flight.time, price: Math.min(...prices), seats: flight.seatsFirst + flight.seatsEconomy, promotion: flight.promotions.length > 0, tag: result.personalized ? 'Según tus rutas' : 'Próximo vuelo' }
    })} /> : <Panel className="text-center"><h2 className="font-semibold">No hay vuelos recomendados disponibles</h2><p className="mt-1 text-sm text-muted-foreground">Prueba otra ruta o fecha de salida.</p><Link className="mt-3 inline-block text-primary underline" href="/vuelos">Buscar vuelos</Link></Panel>}
  </PageShell>
}
