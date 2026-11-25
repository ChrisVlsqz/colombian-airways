import { PageShell, Panel } from '@/components/page-shell'
import { RootTabs } from '@/components/root-tabs'
import { CambioContrasenaForm } from '@/components/action-form'
import { requerirRootListo } from '@/lib/session'

export const metadata = { title: 'Seguridad de root' }
export default async function SeguridadPage() {
  await requerirRootListo()
  return <PageShell ancho="max-w-3xl" titulo="Seguridad" descripcion="Protege tu cuenta root y actualiza tus credenciales."><Panel><CambioContrasenaForm root/></Panel></PageShell>
}
