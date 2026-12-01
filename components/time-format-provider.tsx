'use client'

import { createContext, useContext } from 'react'

export type TimeFormat = '24h' | '12h'
const TimeFormatContext = createContext<{ format: TimeFormat }>({ format: '24h' })

export function TimeFormatProvider({ children }: { children: React.ReactNode }) {
  return <TimeFormatContext.Provider value={{ format: '24h' }}>{children}</TimeFormatContext.Provider>
}

export function useTimeFormat() {
  return useContext(TimeFormatContext)
}

export function formatTime(value: string | null | undefined, format: TimeFormat) {
  if (!value) return '—'
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  if (!match) return '—'
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return '—'
  if (format === '24h') return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  return `${String(hour % 12 || 12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`
}

export function formatDateTime(fecha: string | null, hora: string | null, format: TimeFormat) {
  if (!fecha || !hora) return '—'
  const [year, month, day] = fecha.split('-')
  return `${day}/${month}/${year} ${formatTime(hora, format)}`
}
