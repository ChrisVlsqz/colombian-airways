import { asc } from 'drizzle-orm'
import { PageShell } from '@/components/page-shell'
import { DestinosManager } from '@/components/destinos-manager'
import { db } from '@/lib/db'
import { ciudad } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Configuración de destinos' }
export default async function ConfiguracionDestinosPage() {
  await requerirUsuario(['administrador'])
  const destinos = await db.select({ idCiudad: ciudad.idCiudad, nombre: ciudad.nombre, pais: ciudad.pais, imagenUrl: ciudad.imagenUrl }).from(ciudad).orderBy(asc(ciudad.nombre))
  return <PageShell titulo="Configuración" descripcion="Administra información compartida por todo el sistema.">
    <nav aria-label="Subpestañas de configuración" className="mb-5 flex gap-2 border-b pb-3"><span aria-current="page" className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">Destinos</span></nav>
    <p className="mb-4 text-sm text-muted-foreground">Cada imagen se asocia a la ciudad de destino y se comparte en todos los vuelos que llegan a ella. JPG, PNG o WEBP de hasta 5 MB.</p>
    <DestinosManager destinos={destinos}/>
  </PageShell>
}
