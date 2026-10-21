import { PageShell, Panel } from '@/components/page-shell'
import { CambioContrasenaForm } from '@/components/action-form'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Cambiar contraseña' }
export default async function RootCambiarContrasenaPage() {
  const usuario = await requerirUsuario(['root'])
  return <PageShell ancho="max-w-md" titulo="Cambiar contraseña" descripcion={usuario.debeCambiarContrasena ? 'Debes reemplazar la contraseña inicial para continuar.' : 'Elige una contraseña segura para tu cuenta.'}><Panel><CambioContrasenaForm root/></Panel></PageShell>
}
