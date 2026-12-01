import { eq } from 'drizzle-orm'
import { ConfiguracionClienteTabs } from '@/components/configuracion-cliente-tabs'
import { PageShell, Panel } from '@/components/page-shell'
import { SuscripcionControl } from '@/components/suscripcion-control'
import { db } from '@/lib/db'
import { suscripcionNoticias } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Preferencias' }

export default async function PreferenciasPage() {
  const cliente = await requerirUsuario(['cliente'])
  const [suscripcion] = await db.select({ activa: suscripcionNoticias.activa })
    .from(suscripcionNoticias).where(eq(suscripcionNoticias.userId, cliente.id)).limit(1)
  const activa = suscripcion?.activa ?? false

  return <PageShell titulo="Configuración" descripcion="Administra tus preferencias de cuenta.">
    <ConfiguracionClienteTabs />
    <Panel className="space-y-4">
      <div><h2 className="font-heading text-xl font-semibold">Preferencias de noticias</h2><p className="mt-2 text-sm text-muted-foreground">Controla si quieres recibir novedades y consultar promociones del boletín.</p></div>
      <SuscripcionControl activa={activa}/>
    </Panel>
  </PageShell>
}
