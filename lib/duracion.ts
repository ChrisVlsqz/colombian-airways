export function formatearDuracionVuelo(minutos: number) {
  const total = Math.max(0, Math.trunc(minutos))
  const horas = Math.floor(total / 60)
  const minutosRestantes = total % 60
  return horas > 0
    ? `${total} min (${horas}h ${minutosRestantes}m)`
    : `${total} min (0h ${minutosRestantes}m)`
}
