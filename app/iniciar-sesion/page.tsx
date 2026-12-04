import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { LoginForm } from '@/components/login-form'
import { AlertaFormulario } from '@/components/form-field'
import { obtenerUsuarioActual } from '@/lib/session'

export const metadata: Metadata = { title: 'Iniciar sesión' }

export default async function IniciarSesionPage({
  searchParams,
}: {
  searchParams: Promise<{ registro?: string; updated?: string; continuar?: string; checkin?: string }>
}) {
  if (await obtenerUsuarioActual()) redirect('/')
  const { registro, updated, continuar, checkin } = await searchParams
  return (
    <PageShell
      ancho="max-w-md"
      titulo="Iniciar sesión"
      descripcion={
        <>
          ¿No tienes cuenta?{' '}
          <Link href={continuar === '1' ? '/registro?continuar=1' : '/registro'} className="font-medium text-primary underline-offset-4 hover:underline">
            Regístrate
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {registro === 'ok' && <AlertaFormulario tipo="exito">Tu cuenta se creó correctamente. Ya puedes iniciar sesión.</AlertaFormulario>}
        {continuar === '1' && <AlertaFormulario tipo="error">Debes iniciar sesión o registrarte para completar tu reserva. Conservamos los datos de los viajeros.</AlertaFormulario>}
        {checkin === '1' && <AlertaFormulario tipo="error">Para realizar el check-in y proteger tus datos de viaje, debes iniciar sesión en tu cuenta de cliente.</AlertaFormulario>}
        <Panel>
          <LoginForm contraseñaActualizada={updated === 'true'} />
        </Panel>
      </div>
    </PageShell>
  )
}
