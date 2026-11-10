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

export function FormattedNewsText({ text }: { text: string }) {
  const { format } = useTimeFormat()
  const parts = text.split(/(\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?\b|\b\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}\b)/g)
  return <>{parts.map((part, index) => {
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(part)) {
      const [date, time] = part.replace('T', ' ').split(' ')
      return <span key={index}>{formatDateTime(date, time, format)}</span>
    }
    if (/^\d{2}\/\d{2}\/\d{4} /.test(part)) {
      const [date, time] = part.split(' ')
      const [day, month, year] = date.split('/')
      return <span key={index}>{formatDateTime(`${year}-${month}-${day}`, time, format)}</span>
    }
    return <span key={index}>{part}</span>
  })}</>
}
