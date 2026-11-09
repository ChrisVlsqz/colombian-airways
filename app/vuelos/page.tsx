import { asc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { ciudad } from '@/lib/db/schema'
import { FlightSearch } from '@/components/flight-search'
import type { CiudadRuta } from '@/lib/vuelos'

export const metadata = { title: 'Vuelos disponibles' }

export default async function VuelosPage() {
  const rows = await db.select().from(ciudad).orderBy(asc(ciudad.nombre))
  const ciudades: CiudadRuta[] = rows.map((row) => ({
    idCiudad: row.idCiudad, nombre: row.nombre, pais: row.pais, zonaHoraria: row.zonaHoraria,
    esCapitalNacional: row.esCapitalNacional, esOrigenInternacional: row.esOrigenInternacional, esDestinoInternacional: row.esDestinoInternacional,
  }))
  return <FlightSearch ciudades={ciudades} />
}
