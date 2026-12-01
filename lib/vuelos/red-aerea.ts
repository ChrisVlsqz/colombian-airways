export type CiudadRed = {
  id: number
  nombre: string
  pais: string
  categoria: 'HUB_NACIONAL' | 'HUB_INTERNACIONAL' | 'IMPORTANTE_TURISTICA' | 'SECUNDARIA' | 'INTERNACIONAL'
  destinoInternacional?: boolean
}

export type RutaPermitida = { origenId: number; destinoId: number; tipo: 'NACIONAL' | 'INTERNACIONAL'; frecuenciaMinimaDiaria: number }

const CIUDADES_IMPORTANTES = new Set(['Medellín', 'Cali', 'Barranquilla', 'Bucaramanga', 'Pereira', 'San Andrés', 'Cartagena', 'Santa Marta'])

export function esRutaDirectaPermitida(origen: CiudadRed, destino: CiudadRed, tipo?: 'NACIONAL' | 'INTERNACIONAL') {
  if (origen.id === destino.id) return false
  const internacional = origen.pais !== destino.pais
  if (tipo && (tipo === 'INTERNACIONAL') !== internacional) return false
  if (internacional) {
    const origenHub = origen.pais === 'Colombia' && ['HUB_NACIONAL', 'HUB_INTERNACIONAL'].includes(origen.categoria)
    const destinoHub = destino.pais === 'Colombia' && ['HUB_NACIONAL', 'HUB_INTERNACIONAL'].includes(destino.categoria)
    const origenExterior = origen.pais !== 'Colombia' && origen.categoria === 'INTERNACIONAL' && origen.destinoInternacional !== false
    const destinoExterior = destino.pais !== 'Colombia' && destino.categoria === 'INTERNACIONAL' && destino.destinoInternacional !== false
    return (origenHub && destinoExterior) || (destinoHub && origenExterior)
  }
  if (origen.pais !== 'Colombia' || destino.pais !== 'Colombia') return false
  return origen.categoria === 'HUB_NACIONAL' || destino.categoria === 'HUB_NACIONAL'
    || (CIUDADES_IMPORTANTES.has(origen.nombre) && CIUDADES_IMPORTANTES.has(destino.nombre))
}

export function generarRutasPermitidas(ciudades: CiudadRed[]): RutaPermitida[] {
  const rutas: RutaPermitida[] = []
  for (const origen of ciudades) for (const destino of ciudades) {
    if (!esRutaDirectaPermitida(origen, destino)) continue
    const tipo = origen.pais === destino.pais ? 'NACIONAL' : 'INTERNACIONAL'
    let frecuenciaMinimaDiaria: number
    if (tipo === 'INTERNACIONAL') {
      const hub = origen.pais === 'Colombia' ? origen : destino
      frecuenciaMinimaDiaria = hub.categoria === 'HUB_NACIONAL' ? 10 : 4
    } else if (origen.categoria === 'HUB_NACIONAL' || destino.categoria === 'HUB_NACIONAL') {
      const otraCiudad = origen.categoria === 'HUB_NACIONAL' ? destino : origen
      frecuenciaMinimaDiaria = CIUDADES_IMPORTANTES.has(otraCiudad.nombre) ? 6 : 2
    } else {
      frecuenciaMinimaDiaria = 3
    }
    rutas.push({ origenId: origen.id, destinoId: destino.id, tipo, frecuenciaMinimaDiaria })
  }
  return rutas
}

export function hubsParaEscala(origen: CiudadRed, destino: CiudadRed, bogota?: CiudadRed, medellin?: CiudadRed): CiudadRed[] {
  if (esRutaDirectaPermitida(origen, destino)) return []
  if (destino.pais !== 'Colombia') {
    if (!bogota) return []
    if (origen.categoria === 'SECUNDARIA') return [bogota]
    return [bogota, ...(medellin ? [medellin] : [])].filter((hub) => esRutaDirectaPermitida(origen, hub, 'NACIONAL'))
  }
  return bogota && esRutaDirectaPermitida(origen, bogota, 'NACIONAL') && esRutaDirectaPermitida(bogota, destino, 'NACIONAL') ? [bogota] : []
}

export type SegmentoProgramado = { vueloId: number; origenId: number; destinoId: number; salida: Date; llegada: Date }
export type ItinerarioCalculado = { segmentos: [SegmentoProgramado, SegmentoProgramado]; esperaMinutos: number; duracionTotalMinutos: number }

export function construirItinerariosEscala(
  origenId: number,
  destinoId: number,
  hubIds: number[],
  vuelos: SegmentoProgramado[],
  minimoConexion = 60,
  maximoConexion = 360,
): ItinerarioCalculado[] {
  const resultado: ItinerarioCalculado[] = []
  for (const hubId of hubIds) {
    const primeros = vuelos.filter((flight) => flight.origenId === origenId && flight.destinoId === hubId)
    const segundos = vuelos.filter((flight) => flight.origenId === hubId && flight.destinoId === destinoId)
    for (const primero of primeros) for (const segundo of segundos) {
      const esperaMinutos = (segundo.salida.getTime() - primero.llegada.getTime()) / 60_000
      if (esperaMinutos < minimoConexion || esperaMinutos > maximoConexion) continue
      resultado.push({ segmentos: [primero, segundo], esperaMinutos, duracionTotalMinutos: (segundo.llegada.getTime() - primero.salida.getTime()) / 60_000 })
    }
  }
  return resultado.sort((a, b) => a.segmentos[0].salida.getTime() - b.segmentos[0].salida.getTime() || a.duracionTotalMinutos - b.duracionTotalMinutos)
}
