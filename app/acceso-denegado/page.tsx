import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'

export const metadata: Metadata = { title: 'Acceso denegado' }

export default function AccesoDenegadoPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-primary">
        <ShieldAlert className="size-7" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-3xl font-semibold">Acceso denegado</h1>
      <p className="text-muted-foreground">Tu rol no tiene permiso para acceder a esta sección.</p>
      <Link href="/" className={buttonVariants({ size: 'lg' })}>
        Volver al inicio
      </Link>
    </main>
  )
}
