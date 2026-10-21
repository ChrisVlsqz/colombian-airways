import { cn } from '@/lib/utils'

export function UserAvatar({
  nombre,
  imagen,
  className,
}: {
  nombre: string
  imagen: string | null
  className?: string
}) {
  const iniciales = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15 text-xs font-semibold ring-1 ring-white/30',
        className,
      )}
    >
      {imagen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imagen} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{iniciales || '?'}</span>
      )}
    </span>
  )
}
