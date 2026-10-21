import Link from 'next/link'
import { PageShell, Panel } from '@/components/page-shell'
import { CrearAdminForm } from '@/components/action-form'
import { requerirRootListo } from '@/lib/session'

export const metadata = { title: 'Panel root' }
export default async function RootPage() {
  await requerirRootListo()
  return <PageShell titulo="Panel root" descripcion="Administra las cuentas con rol administrador.">
    <div className="grid gap-6 md:grid-cols-2"><Panel><h2 className="mb-5 font-heading text-xl font-semibold">Crear administrador</h2><CrearAdminForm/></Panel>
      <Panel className="flex flex-col gap-3"><h2 className="font-heading text-xl font-semibold">Seguridad de la cuenta</h2><p className="text-sm text-muted-foreground">Actualiza tu contraseña de acceso.</p><Link href="/root/cambiar-contrasena" className="text-primary underline">Cambiar contraseña</Link></Panel></div>
  </PageShell>
}
