import Link from 'next/link'
import { and, desc, eq, gte, ilike, lte, or } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { RootTabs } from '@/components/root-tabs'
import { requerirRootListo } from '@/lib/session'
import { db } from '@/lib/db'
import { auditoriaAdmin } from '@/lib/db/schema'

export const metadata = { title: 'Auditoría de administradores' }
export default async function AuditoriaPage({ searchParams }: { searchParams: Promise<{ admin?: string; desde?: string; hasta?: string; modulo?: string; accion?: string }> }) {
  await requerirRootListo(); const f = await searchParams; const where = []
  if (f.admin?.trim()) where.push(or(ilike(auditoriaAdmin.administradorNombre, `%${f.admin.trim()}%`), ilike(auditoriaAdmin.administradorCorreo, `%${f.admin.trim()}%`), ilike(auditoriaAdmin.administradorId, `%${f.admin.trim()}%`))!)
  if (f.desde && /^\d{4}-\d{2}-\d{2}$/.test(f.desde)) where.push(gte(auditoriaAdmin.createdAt, new Date(`${f.desde}T00:00:00-05:00`)))
  if (f.hasta && /^\d{4}-\d{2}-\d{2}$/.test(f.hasta)) where.push(lte(auditoriaAdmin.createdAt, new Date(`${f.hasta}T23:59:59.999-05:00`)))
  if (f.modulo?.trim()) where.push(eq(auditoriaAdmin.modulo, f.modulo.trim().toUpperCase()))
  if (f.accion?.trim()) where.push(eq(auditoriaAdmin.accion, f.accion.trim().toUpperCase()))
  const rows = await db.select().from(auditoriaAdmin).where(where.length ? and(...where) : undefined).orderBy(desc(auditoriaAdmin.createdAt)).limit(100)
  return <PageShell titulo="Auditoría" descripcion="Trazabilidad de las acciones realizadas por administradores."><Panel>
    <form method="get" className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><input name="admin" defaultValue={f.admin} placeholder="Administrador, correo o ID" className="h-10 rounded-md border bg-background px-3"/><input name="desde" type="date" defaultValue={f.desde} className="h-10 rounded-md border bg-background px-3"/><input name="hasta" type="date" defaultValue={f.hasta} className="h-10 rounded-md border bg-background px-3"/><input name="modulo" defaultValue={f.modulo} placeholder="Módulo" className="h-10 rounded-md border bg-background px-3"/><input name="accion" defaultValue={f.accion} placeholder="Acción" className="h-10 rounded-md border bg-background px-3"/><button className="h-10 rounded-md bg-primary px-4 text-primary-foreground">Filtrar</button><Link className="h-10 rounded-md border px-4 py-2" href="/root/auditoria">Limpiar</Link></form>
    <div className="space-y-3">{rows.map(row => <article key={row.id} className="rounded-lg border p-3 text-sm"><p className="font-medium">{row.accion} · {row.modulo}/{row.entidad} · registro {row.registroId ?? '—'}</p><p>{row.administradorNombre} · {row.administradorCorreo} (ID {row.administradorId ?? '—'}) · {row.createdAt.toLocaleString('es-CO')} · IP {row.ip ?? 'no disponible'}</p>{row.valoresAnteriores && <details><summary>Valores anteriores</summary><pre className="overflow-auto whitespace-pre-wrap">{row.valoresAnteriores}</pre></details>}{row.valoresNuevos && <details><summary>Valores nuevos</summary><pre className="overflow-auto whitespace-pre-wrap">{row.valoresNuevos}</pre></details>}</article>)}{!rows.length && <p className="text-sm text-muted-foreground">No hay acciones que coincidan con esos filtros.</p>}</div>
  </Panel></PageShell>
}
