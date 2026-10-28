import Link from 'next/link'
import { PageShell, Panel } from '@/components/page-shell'
import { CrearAdminForm } from '@/components/action-form'
import { requerirRootListo } from '@/lib/session'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { cambiarEstadoAdministrador } from '@/app/actions/root'

export const metadata = { title: 'Panel root' }
export default async function RootPage() {
  await requerirRootListo()
  const administradores = await db.select({ id: user.id, name: user.name, email: user.email, active: user.active }).from(user).where(eq(user.role, 'administrador')).orderBy(user.createdAt)
  return <PageShell titulo="Panel root" descripcion="Administra las cuentas con rol administrador.">
    <div className="grid gap-6 md:grid-cols-2"><Panel><h2 className="mb-5 font-heading text-xl font-semibold">Crear administrador</h2><CrearAdminForm/></Panel>
      <Panel className="flex flex-col gap-3"><h2 className="font-heading text-xl font-semibold">Seguridad de la cuenta</h2><p className="text-sm text-muted-foreground">Actualiza tu contraseña de acceso.</p><Link href="/root/cambiar-contrasena" className="text-primary underline">Cambiar contraseña</Link></Panel>
      <Panel className="md:col-span-2"><h2 className="mb-4 font-heading text-xl font-semibold">Administradores</h2>{administradores.length ? <ul className="space-y-3">{administradores.map(a => <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"><div><p className="font-medium">{a.name}</p><p className="text-sm text-muted-foreground">{a.email} · {a.active ? 'Activo' : 'Desactivado'}</p></div><form action={cambiarEstadoAdministrador}><input type="hidden" name="id" value={a.id}/><input type="hidden" name="activo" value={String(!a.active)}/><button className="rounded-md border px-3 py-2 text-sm">{a.active ? 'Desactivar' : 'Activar'}</button></form></li>)}</ul> : <p className="text-sm text-muted-foreground">No hay administradores.</p>}</Panel></div>
  </PageShell>
}
