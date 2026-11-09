'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type TimeFormat = '24h' | '12h'
type TimeFormatContextValue = { format: TimeFormat; toggle: () => void }
const TimeFormatContext = createContext<TimeFormatContextValue>({ format: '24h', toggle: () => {} })
const STORAGE_KEY = 'colombian-airways:time-format'

export function TimeFormatProvider({ children }: { children: React.ReactNode }) {
  const [format, setFormat] = useState<TimeFormat>('24h')
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored === '12h' || stored === '24h') setFormat(stored)
    } catch { /* El formato predeterminado sigue disponible si el navegador bloquea localStorage. */ }
  }, [])
  const toggle = useCallback(() => {
    setFormat((current) => {
      const next = current === '24h' ? '12h' : '24h'
      try { window.localStorage.setItem(STORAGE_KEY, next) } catch { /* La preferencia se conserva durante esta sesión. */ }
      return next
    })
  }, [])
  const value = useMemo(() => ({ format, toggle }), [format, toggle])
  return <TimeFormatContext.Provider value={value}>{children}</TimeFormatContext.Provider>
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
