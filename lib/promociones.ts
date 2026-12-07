export const MARCADOR_PROMOCION_DESCUENTO = '[DESCUENTO_V1]'

export function usaDescuentoPromocional(titulo: string) {
  return titulo.includes(MARCADOR_PROMOCION_DESCUENTO)
}

/** Antes de DESCUENTO_V1, valor_promocional guardaba directamente la tarifa final. */
export function calcularPrecioPromocional(precioBase: number, valorPromocional: number, titulo: string) {
  return usaDescuentoPromocional(titulo) ? Math.max(0, precioBase - valorPromocional) : valorPromocional
}

export function calcularDescuentoPromocional(precioBase: number, valorPromocional: number, titulo: string) {
  return Math.max(0, precioBase - calcularPrecioPromocional(precioBase, valorPromocional, titulo))
}
