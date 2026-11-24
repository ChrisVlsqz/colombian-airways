import Image from 'next/image'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type DashboardAction = { href: string; label: string }

export function DashboardWelcome({
  nombre,
  etiqueta,
  descripcion,
  accionPrincipal,
  accionSecundaria,
  resumen,
}: {
  nombre: string
  etiqueta: string
  descripcion: string
  accionPrincipal: DashboardAction
  accionSecundaria: DashboardAction
  resumen: React.ReactNode
}) {
  const primerNombre = nombre.trim().split(/\s+/)[0] || 'viajero'

  return (
    <section aria-labelledby="dashboard-welcome-title" className="relative isolate overflow-hidden bg-[#1b1d22] text-white">
      <Image
        src="/images/hero.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover object-center opacity-55"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#11151c]/95 via-[#11151c]/80 to-[#11151c]/35" />
      <div className="mx-auto grid w-full max-w-6xl gap-9 px-4 py-12 sm:py-14 md:min-h-[390px] md:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)] md:items-center md:gap-12 md:py-16">
        <div>
          <p className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white/85 backdrop-blur-sm">
            {etiqueta}
          </p>
          <h1 id="dashboard-welcome-title" className="mt-5 max-w-2xl text-balance font-heading text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
            ¡Hola, {primerNombre}!
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg">
            {descripcion}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={accionPrincipal.href} className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 text-base')}>
              {accionPrincipal.label}
            </Link>
            <Link
              href={accionSecundaria.href}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-11 border-white/40 bg-white/5 px-5 text-base text-white backdrop-blur-sm hover:bg-white/15 hover:text-white',
              )}
            >
              {accionSecundaria.label}
            </Link>
          </div>
        </div>
        <div className="md:justify-self-end md:w-full md:max-w-sm">{resumen}</div>
      </div>
    </section>
  )
}
