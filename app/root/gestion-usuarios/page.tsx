import { PageShell, Panel } from '@/components/page-shell'
import { RootTabs } from '@/components/root-tabs'
import { CrearAdminForm } from '@/components/action-form'
import { requerirRootListo } from '@/lib/session'

export const metadata = { title: 'Gestión de usuarios root' }
export default async function GestionUsuariosPage() {
  await requerirRootListo()
  return <PageShell titulo="Gestión de usuarios" descripcion="Crea cuentas administrativas para el sistema."><Panel><h2 className="mb-5 font-heading text-xl font-semibold">Crear administrador</h2><CrearAdminForm/></Panel></PageShell>
}
