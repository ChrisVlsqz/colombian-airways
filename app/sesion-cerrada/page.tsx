import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, Clock } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { LimpiarBorradoresAlSalir } from '@/components/limpiar-borradores-al-salir'

export const metadata: Metadata = { title: 'Sesión cerrada' }

export default async function SesionCerradaPage({
  searchParams,
}: {
  searchParams: Promise<{ motivo?: string }>
}) {
  const { motivo } = await searchParams
  const inactividad = motivo === 'inactividad'
  const Icono = inactividad ? Clock : CheckCircle2
  return (
    <>
    <LimpiarBorradoresAlSalir />
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-primary">
        <Icono className="size-7" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-3xl font-semibold">
        {inactividad ? 'Tu sesión expiró' : 'Sesión cerrada'}
      </h1>
      <p className="text-muted-foreground">
        {inactividad
          ? 'Cerramos tu sesión por inactividad para proteger tu cuenta.'
          : 'Cerraste tu sesión correctamente. ¡Gracias por volar con nosotros!'}
      </p>
      <div className="flex gap-3">
        <Link href="/iniciar-sesion" className={buttonVariants({ size: 'lg' })}>
          Iniciar sesión
        </Link>
        <Link href="/" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}>
          Ir al inicio
        </Link>
      </div>
    </main>
    </>
  )
}
