'use client'

import { useTimeFormat, formatDateTime } from '@/components/time-format-provider'
import { convertirHoraLocalAInstante, convertirInstanteAHoraLocal } from '@/lib/vuelos'
import { formatearDuracionVuelo } from '@/lib/duracion'

export function FlightTimeZones({ salidaFecha, salidaHora, llegadaFecha, llegadaHora, duracionMinutos, zonaOrigen, zonaDestino }: {
  salidaFecha: string; salidaHora: string; llegadaFecha: string; llegadaHora: string; duracionMinutos: number; zonaOrigen: string; zonaDestino: string
}) {
  const { format } = useTimeFormat()
  try {
    const salida = convertirHoraLocalAInstante(`${salidaFecha}T${salidaHora.slice(0, 5)}`, zonaOrigen)
    const llegada = new Date(salida.getTime() + duracionMinutos * 60_000)
    const horaEquivalente = (instante: Date, zona: string) => {
      const [fecha, hora] = convertirInstanteAHoraLocal(instante, zona).split('T')
      return formatDateTime(fecha, hora, format)
    }
    return <div className="space-y-2 text-sm">
      <p><span className="font-medium">Salida:</span> {formatDateTime(salidaFecha, salidaHora, format)} ({zonaOrigen}) · {horaEquivalente(salida, zonaDestino)} ({zonaDestino})</p>
      <p><span className="font-medium">Llegada:</span> {horaEquivalente(llegada, zonaOrigen)} ({zonaOrigen}) · {formatDateTime(llegadaFecha, llegadaHora, format)} ({zonaDestino})</p>
      <p><span className="font-medium">Duración:</span> {formatearDuracionVuelo(duracionMinutos)}</p>
    </div>
  } catch {
    return <div className="space-y-1 text-sm"><p>Salida local: {formatDateTime(salidaFecha, salidaHora, format)} ({zonaOrigen})</p><p>Llegada local: {formatDateTime(llegadaFecha, llegadaHora, format)} ({zonaDestino})</p><p><span className="font-medium">Duración:</span> {formatearDuracionVuelo(duracionMinutos)}</p></div>
  }
}
