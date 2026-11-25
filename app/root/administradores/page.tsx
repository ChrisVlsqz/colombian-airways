import Link from 'next/link'
import { and, count, eq, ilike, or } from 'drizzle-orm'
import { cambiarEstadoAdministrador } from '@/app/actions/root'
import { PageShell, Panel } from '@/components/page-shell'
import { RootTabs } from '@/components/root-tabs'
import { requerirRootListo } from '@/lib/session'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'

export const metadata = { title: 'Administradores' }
export default async function AdministradoresPage({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string; pagina?: string }> }) {
  await requerirRootListo()
  const f = await searchParams, pagina = Math.max(1, Number.parseInt(f.pagina ?? '1', 10) || 1)
  const where = [eq(user.role, 'administrador')]
  if (f.q?.trim()) where.push(or(ilike(user.name, `%${f.q.trim()}%`), ilike(user.email, `%${f.q.trim()}%`), ilike(user.id, `%${f.q.trim()}%`))!)
  if (f.estado === 'activo') where.push(eq(user.active, true))
  if (f.estado === 'inactivo') where.push(eq(user.active, false))
  const [admins, totals] = await Promise.all([db.select({ id: user.id, name: user.name, email: user.email, active: user.active }).from(user).where(and(...where)).orderBy(user.createdAt).limit(20).offset((pagina - 1) * 20), db.select({ total: count() }).from(user).where(and(...where))])
  const total = Number(totals[0]?.total ?? 0)
  return <PageShell titulo="Administradores" descripcion="Consulta y administra el acceso de las cuentas administrativas."><Panel>
    <form method="get" className="mb-5 flex flex-wrap gap-2"><input name="q" defaultValue={f.q} placeholder="Nombre, correo o ID" className="h-10 rounded-md border bg-background px-3"/><select name="estado" defaultValue={f.estado ?? ''} className="h-10 rounded-md border bg-background px-3"><option value="">Todos los estados</option><option value="activo">Activo</option><option value="inactivo">Desactivado</option></select><button className="rounded-md bg-primary px-4 text-primary-foreground">Buscar</button><Link className="rounded-md border px-4 py-2" href="/root/administradores">Limpiar</Link></form>
    <ul className="space-y-3">{admins.map(a => <li key={a.id} className="border-b pb-3"><div><p className="font-medium">{a.name}</p><p className="text-sm text-muted-foreground">{a.email} · ID {a.id}</p><p className={`mt-1 flex items-center gap-2 text-sm ${a.active ? 'text-green-700' : 'text-red-700'}`}><span aria-hidden="true" className={`size-2.5 rounded-full ${a.active ? 'bg-green-600' : 'bg-red-600'}`}/>{a.active ? 'Activo' : 'Desactivado'}</p></div><form action={cambiarEstadoAdministrador} className="mt-3"><input type="hidden" name="id" value={a.id}/><input type="hidden" name="activo" value={String(!a.active)}/><button className="rounded-md border px-3 py-2 text-sm">{a.active ? 'Desactivar' : 'Activar'}</button></form></li>)}</ul>
    {!admins.length && <p className="text-sm text-muted-foreground">No hay administradores para esos filtros.</p>}<div className="mt-4 flex justify-between text-sm"><span>{total} administradores · página {pagina}</span><div className="flex gap-3">{pagina > 1 && <Link href={href(f, pagina - 1)}>Anterior</Link>}{pagina * 20 < total && <Link href={href(f, pagina + 1)}>Siguiente</Link>}</div></div>
  </Panel></PageShell>
}
function href(f: { q?: string; estado?: string }, pagina: number) { const p = new URLSearchParams(); if (f.q) p.set('q', f.q); if (f.estado) p.set('estado', f.estado); p.set('pagina', String(pagina)); return `/root/administradores?${p}` }
