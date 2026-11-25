import { and, count, eq } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { RootTabs } from '@/components/root-tabs'
import { requerirRootListo } from '@/lib/session'
import { db } from '@/lib/db'
import { noticia, user, vuelo } from '@/lib/db/schema'

export const metadata = { title: 'Panel root' }

export default async function RootPage() {
  await requerirRootListo()
  const [vuelosRows, noticiasRows, adminsActivosRows, adminsInactivosRows] = await Promise.all([
    db.select({ total: count() }).from(vuelo).where(eq(vuelo.estado, 'PROGRAMADO')),
    db.select({ total: count() }).from(noticia),
    db.select({ total: count() }).from(user).where(and(eq(user.role, 'administrador'), eq(user.active, true))),
    db.select({ total: count() }).from(user).where(and(eq(user.role, 'administrador'), eq(user.active, false))),
  ])
  const adminsActivos = Number(adminsActivosRows[0]?.total ?? 0), adminsInactivos = Number(adminsInactivosRows[0]?.total ?? 0)
  const totalAdmins = adminsActivos + adminsInactivos
  return <PageShell titulo="Resumen del sistema" descripcion="Indicadores administrativos generales.">
    
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Metric title="Administradores" value={totalAdmins} detail={`${adminsActivos} activos · ${adminsInactivos} desactivados`} />
      <Metric title="Vuelos programados" value={vuelosRows[0]?.total ?? 0} detail="Vuelos con operación pendiente" />
      <Metric title="Noticias" value={noticiasRows[0]?.total ?? 0} detail="Publicadas y archivadas" />
    </div>
    <Panel className="mt-6"><h2 className="font-heading text-xl font-semibold">Estado de administradores</h2><div className="mt-4 flex flex-wrap items-center gap-8"><Donut activos={adminsActivos} inactivos={adminsInactivos}/><p className="text-sm text-muted-foreground">La gráfica resume las cuentas administrativas activas y desactivadas.</p></div></Panel>
  </PageShell>
}

function Metric({ title, value, detail }: { title: string; value: number | string; detail: string }) {
  return <Panel><p className="text-sm text-muted-foreground">{title}</p><p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></Panel>
}

function Donut({ activos, inactivos }: { activos: number; inactivos: number }) {
  const total = activos + inactivos
  const porcentaje = total ? Math.round(activos / total * 100) : 0
  return <div aria-label={`${porcentaje}% activos`} role="img" className="relative size-32 shrink-0 rounded-full" style={{ background: `conic-gradient(#16a34a ${porcentaje}%, #ef4444 ${porcentaje}% 100%)` }}><div className="absolute inset-[18%] flex items-center justify-center rounded-full bg-card text-sm font-semibold">{porcentaje}%</div></div>
}
