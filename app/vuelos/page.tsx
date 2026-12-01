import { asc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { ciudad } from '@/lib/db/schema'
import { FlightSearch } from '@/components/flight-search'
import type { CiudadRuta } from '@/lib/vuelos'
import { fechaHoyEnBogota } from '@/lib/vuelos'
import { vuelosInicialesDisponibles } from '@/app/actions/busqueda'

export const metadata = { title: 'Vuelos disponibles' }
export const dynamic = 'force-dynamic'

export default async function VuelosPage() {
  const [rows, initialResult] = await Promise.all([
    db.select().from(ciudad).orderBy(asc(ciudad.nombre)),
    vuelosInicialesDisponibles(),
  ])
  const ciudades: CiudadRuta[] = rows.map((row) => ({
    idCiudad: row.idCiudad, nombre: row.nombre, pais: row.pais, zonaHoraria: row.zonaHoraria,
    esCapitalNacional: row.esCapitalNacional, esOrigenInternacional: row.esOrigenInternacional, esDestinoInternacional: row.esDestinoInternacional, categoriaConectividad: row.categoriaConectividad as CiudadRuta['categoriaConectividad'],
  }))
  return <FlightSearch ciudades={ciudades} fechaMinima={fechaHoyEnBogota()} initialResult={initialResult} />
}
