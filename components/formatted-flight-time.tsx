'use client'

import { useTimeFormat, formatDateTime, formatTime } from '@/components/time-format-provider'

export function FormattedFlightDateTime({ date, time }: { date: string | null; time: string | null }) {
  const { format } = useTimeFormat()
  return <>{formatDateTime(date, time, format)}</>
}

export function FormattedFlightTime({ time }: { time: string | null }) {
  const { format } = useTimeFormat()
  return <>{formatTime(time, format)}</>
}

export function FormattedTimestamp({ value, timeZone = 'America/Bogota' }: { value: string; timeZone?: string }) {
  const { format } = useTimeFormat()
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return <>—</>
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  const get = (key: string) => parts.find((part) => part.type === key)?.value ?? ''
  return <>{formatDateTime(`${get('year')}-${get('month')}-${get('day')}`, `${get('hour')}:${get('minute')}`, format)}</>
}
