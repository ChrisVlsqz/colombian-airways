'use client'

import { Clock3 } from 'lucide-react'
import { useTimeFormat } from '@/components/time-format-provider'

export function TimeFormatToggle() {
  const { format, toggle } = useTimeFormat()
  return <button type="button" onClick={toggle} aria-label={`Cambiar a formato de ${format === '24h' ? '12' : '24'} horas`} aria-pressed={format === '12h'} className="inline-flex items-center gap-1.5 rounded-md border border-white/25 px-2.5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-white/10">
    <Clock3 aria-hidden="true" className="size-4" /> <span>{format === '24h' ? '24 h' : '12 h'}</span>
  </button>
}
