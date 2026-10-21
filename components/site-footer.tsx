import Image from 'next/image'

export function SiteFooter() {
  return (
    <footer className="bg-[#1b1d22] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between">
        <Image
          src="/images/logo.png"
          alt="Colombian Airways"
          width={2048}
          height={768}
          className="h-14 w-auto rounded-md"
        />
        <p className="text-sm text-white/70">
          {'© '}
          {new Date().getFullYear()} Colombian Airways. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  )
}
