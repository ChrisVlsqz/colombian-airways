import { PageShell, Panel } from '@/components/page-shell'
import { RecuperarContrasenaForm } from '@/components/auth-email-forms'

export const metadata = { title: 'Recuperar contraseña' }

export default function RecuperarContrasenaPage() {
  return <PageShell ancho="max-w-md" titulo="¿Olvidaste tu contraseña?" descripcion="Confirma tu usuario o correo y la fecha de nacimiento registrada para elegir una contraseña nueva.">
    <Panel><RecuperarContrasenaForm/></Panel>
  </PageShell>
}
