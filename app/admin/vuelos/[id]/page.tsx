import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { ProgramarVueloForm } from '@/components/vuelos-admin-forms'
import { PageShell, Panel } from '@/components/page-shell'
import { db } from '@/lib/db'
import { ciudad, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { listaCiudadesActivas } from '@/app/actions/vuelos'

export const metadata = { title: 'Editar vuelo' }

export default async function EditarVueloPage({ params }: { params: Promise<{ id: string }> }) {
  await requerirUsuario(['administrador'])
  const { id } = await params
  const idVuelo = Number(id)
  if (!Number.isSafeInteger(idVuelo) || idVuelo <= 0) notFound()
  const [fila] = await db.select({ vuelo, nombreOrigen: ciudad.nombre }).from(vuelo)
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).where(eq(vuelo.idVuelo, idVuelo)).limit(1)
  if (!fila || fila.vuelo.estado !== 'PROGRAMADO') notFound()
  const ciudades = (await listaCiudadesActivas()).map((c) => ({
    idCiudad: c.idCiudad, nombre: c.nombre, pais: c.pais, zonaHoraria: c.zonaHoraria,
    esCapitalNacional: c.esCapitalNacional, esOrigenInternacional: c.esOrigenInternacional,
    esDestinoInternacional: c.esDestinoInternacional, categoriaConectividad: c.categoriaConectividad as 'HUB_NACIONAL' | 'HUB_INTERNACIONAL' | 'IMPORTANTE_TURISTICA' | 'SECUNDARIA' | 'INTERNACIONAL',
  }))
  return <PageShell titulo={`Editar ${fila.vuelo.codigoVuelo}`} descripcion={`Ruta desde ${fila.nombreOrigen}. Solo se pueden editar vuelos programados y futuros.`}>
    <Panel className="flex flex-col gap-5"><ProgramarVueloForm ciudades={ciudades} initial={fila.vuelo} /><Link href="/admin/vuelos" className="text-sm text-primary underline">Volver a vuelos</Link></Panel>
  </PageShell>
}
