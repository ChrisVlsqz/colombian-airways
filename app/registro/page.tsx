import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { RegistroForm } from '@/components/registro-form'
import { obtenerUsuarioActual } from '@/lib/session'

export const metadata: Metadata = { title: 'Crear cuenta' }

export default async function RegistroPage() {
  if (await obtenerUsuarioActual()) redirect('/')
  return (
    <PageShell
      titulo="Crea tu cuenta"
      descripcion={
        <>
          ¿Ya tienes una cuenta?{' '}
          <Link href="/iniciar-sesion" className="font-medium text-primary underline-offset-4 hover:underline">
            Inicia sesión
          </Link>
        </>
      }
    >
      <Panel>
        <RegistroForm />
      </Panel>
    </PageShell>
  )
}
