/** Coordenadas aproximadas de los centros urbanos del catálogo de rutas. */
const coordenadasPorCiudad: Record<string, readonly [latitud: number, longitud: number]> = {
  leticia: [-4.2153, -69.9406],
  medellin: [6.2442, -75.5812],
  arauca: [7.0847, -70.7591],
  barranquilla: [10.9685, -74.7813],
  cartagena: [10.3910, -75.4794],
  tunja: [5.5446, -73.3576],
  manizales: [5.0703, -75.5138],
  florencia: [1.6144, -75.6062],
  yopal: [5.3378, -72.3959],
  popayan: [2.4448, -76.6147],
  valledupar: [10.4631, -73.2532],
  quibdo: [5.6947, -76.6611],
  monteria: [8.7479, -75.8814],
  bogota: [4.7110, -74.0721],
  inirida: [3.8653, -67.9239],
  'san jose del guaviare': [2.5729, -72.6459],
  neiva: [2.9273, -75.2819],
  riohacha: [11.5444, -72.9072],
  'santa marta': [11.2408, -74.1990],
  villavicencio: [4.1420, -73.6266],
  pasto: [1.2136, -77.2811],
  cucuta: [7.8891, -72.4967],
  mocoa: [1.1493, -76.6466],
  armenia: [4.5339, -75.6811],
  pereira: [4.8143, -75.6946],
  'san andres': [12.5847, -81.7006],
  bucaramanga: [7.1193, -73.1227],
  sincelejo: [9.3047, -75.3978],
  ibague: [4.4389, -75.2322],
  cali: [3.4516, -76.5320],
  mitu: [1.2535, -70.2339],
  'puerto carreno': [6.1890, -67.4859],
  madrid: [40.4168, -3.7038],
  londres: [51.5072, -0.1276],
  'new york': [40.7128, -74.0060],
  'buenos aires': [-34.6037, -58.3816],
  miami: [25.7617, -80.1918],
}

function claveCiudad(nombre: string) {
  return nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

/** Calcula la duración estimada con Haversine, 800 km/h y 20 minutos de maniobra. */
export function estimarDuracionVueloMinutos(origen: string, destino: string) {
  const puntoOrigen = coordenadasPorCiudad[claveCiudad(origen)]
  const puntoDestino = coordenadasPorCiudad[claveCiudad(destino)]
  if (!puntoOrigen || !puntoDestino) throw new Error('No hay coordenadas disponibles para una de las ciudades seleccionadas.')
  if (origen === destino) throw new Error('El origen y el destino deben ser distintos.')

  const radianes = (grados: number) => grados * Math.PI / 180
  const [latitudOrigen, longitudOrigen] = puntoOrigen
  const [latitudDestino, longitudDestino] = puntoDestino
  const deltaLatitud = radianes(latitudDestino - latitudOrigen)
  const deltaLongitud = radianes(longitudDestino - longitudOrigen)
  const aSinLimitar = Math.sin(deltaLatitud / 2) ** 2
    + Math.cos(radianes(latitudOrigen)) * Math.cos(radianes(latitudDestino)) * Math.sin(deltaLongitud / 2) ** 2
  const a = Math.min(1, Math.max(0, aSinLimitar))
  const distanciaKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.ceil(distanciaKm / 800 * 60 + 20)
}

export function formatearDuracionEstimada(minutos: number) {
  const horas = Math.floor(minutos / 60)
  const minutosRestantes = minutos % 60
  return `${minutos} min (${horas ? `${horas}h ` : ''}${minutosRestantes}m)`
}
