import assert from 'node:assert/strict'
import test from 'node:test'
import { formatearDuracionVuelo } from '../lib/duracion'
import { fechaHoyEnBogota } from '../lib/vuelos'
import { grupoTieneMenoresSinAdulto, operacionSchema, reservaVencida, viajeroSchema } from '../lib/reservas/reglas'
import { detectarFranquicia } from '../lib/finanzas/franquicias'
import { construirItinerariosEscala, esRutaDirectaPermitida, generarRutasPermitidas, hubsParaEscala, type CiudadRed } from '../lib/vuelos/red-aerea'

const viajero = {
  documento: 'CC-12345678',
  nombres: 'Laura',
  apellidos: 'Rojas',
  fechaNacimiento: '1995-10-01',
  genero: 'FEMENINO',
  telefono: '310 555 0142',
  correo: 'laura@example.com',
  nombreContacto: 'Ana Rojas',
  telefonoContacto: '311 555 0178',
}

test('formatea duración en minutos y horas', () => {
  assert.equal(formatearDuracionVuelo(90), '90 min (1h 30m)')
  assert.equal(formatearDuracionVuelo(45), '45 min (0h 45m)')
  assert.equal(formatearDuracionVuelo(0), '0 min (0h 0m)')
})

test('calcula hoy según Bogotá alrededor del cambio de día UTC', () => {
  assert.equal(fechaHoyEnBogota(new Date('2026-11-20T04:59:00.000Z')), '2026-11-19')
  assert.equal(fechaHoyEnBogota(new Date('2026-11-20T05:00:00.000Z')), '2026-11-20')
})

test('trata el vencimiento exacto como expirado y permite reservas sin fecha límite', () => {
  const ahora = new Date('2026-11-19T12:00:00.000Z')
  assert.equal(reservaVencida(new Date('2026-11-19T11:59:59.999Z'), ahora), true)
  assert.equal(reservaVencida(new Date('2026-11-19T12:00:00.000Z'), ahora), true)
  assert.equal(reservaVencida(new Date('2026-11-19T12:00:00.001Z'), ahora), false)
  assert.equal(reservaVencida(null, ahora), false)
})

test('reconoce franquicias comunes y deja las desconocidas como OTRA', () => {
  assert.equal(detectarFranquicia('4111111111111111'), 'VISA')
  assert.equal(detectarFranquicia('5555555555554444'), 'MASTERCARD')
  assert.equal(detectarFranquicia('378282246310005'), 'AMEX')
  assert.equal(detectarFranquicia('6011111111111117'), 'DISCOVER')
  assert.equal(detectarFranquicia('9999999999999995'), 'OTRA')
})

test('rechaza teléfonos con caracteres no admitidos con mensaje claro', () => {
  const parsed = viajeroSchema.safeParse({ ...viajero, telefono: '310-ABC-0142' })
  assert.equal(parsed.success, false)
  if (!parsed.success) {
    assert.equal(parsed.error.issues[0]?.path[0], 'telefono')
    assert.match(parsed.error.issues[0]?.message ?? '', /solo debe contener dígitos/)
  }
})

test('rechaza teléfonos de emergencia iguales aunque tengan formato distinto', () => {
  const parsed = viajeroSchema.safeParse({ ...viajero, telefonoContacto: '310-555-0142' })
  assert.equal(parsed.success, false)
  if (!parsed.success) assert.ok(parsed.error.issues.some((issue) => issue.path[0] === 'telefonoContacto' && /debe ser diferente/.test(issue.message)))
})

const ciudadesRed: CiudadRed[] = [
  { id: 1, nombre: 'Bogotá', pais: 'Colombia', categoria: 'HUB_NACIONAL' },
  { id: 2, nombre: 'Medellín', pais: 'Colombia', categoria: 'HUB_INTERNACIONAL' },
  { id: 3, nombre: 'Cali', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 4, nombre: 'Barranquilla', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 5, nombre: 'Bucaramanga', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 6, nombre: 'Pereira', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 7, nombre: 'San Andrés', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 8, nombre: 'Cartagena', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 9, nombre: 'Santa Marta', pais: 'Colombia', categoria: 'IMPORTANTE_TURISTICA' },
  { id: 10, nombre: 'Yopal', pais: 'Colombia', categoria: 'SECUNDARIA' },
  { id: 11, nombre: 'Sincelejo', pais: 'Colombia', categoria: 'SECUNDARIA' },
  ...['Madrid', 'Londres', 'New York', 'Buenos Aires', 'Miami'].map((nombre, index) => ({ id: 20 + index, nombre, pais: 'Exterior', categoria: 'INTERNACIONAL' as const, destinoInternacional: true })),
]

test('aplica conectividad directa nacional e internacional', () => {
  const city = (name: string) => ciudadesRed.find((item) => item.nombre === name)!
  assert.equal(esRutaDirectaPermitida(city('Bogotá'), city('Yopal')), true)
  assert.equal(esRutaDirectaPermitida(city('Yopal'), city('Sincelejo')), true)
  assert.equal(esRutaDirectaPermitida(city('Cartagena'), city('Santa Marta')), true)
  for (const origin of ['Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena']) {
    assert.equal(esRutaDirectaPermitida(city(origin), city('Miami')), true)
    assert.equal(esRutaDirectaPermitida(city('Miami'), city(origin)), true)
  }
  assert.equal(esRutaDirectaPermitida(city('Barranquilla'), city('Miami')), false)
  assert.equal(esRutaDirectaPermitida(city('Bogotá'), city('Miami')), true)
  assert.equal(esRutaDirectaPermitida(city('Medellín'), city('Miami')), true)
  assert.deepEqual(hubsParaEscala(city('Yopal'), city('Sincelejo'), city('Bogotá'), city('Medellín')).map((hub) => hub.nombre), ['Bogotá', 'Medellín'])
  assert.deepEqual(hubsParaEscala(city('Yopal'), city('Miami'), city('Bogotá'), city('Medellín'), ciudadesRed).map((hub) => hub.nombre), ['Bogotá', 'Medellín', 'Cali', 'Pereira', 'Cartagena'])
  assert.deepEqual(hubsParaEscala(city('Miami'), city('Yopal'), city('Bogotá'), city('Medellín'), ciudadesRed).map((hub) => hub.nombre), ['Bogotá', 'Medellín', 'Cali', 'Pereira', 'Cartagena'])
  assert.deepEqual(hubsParaEscala(city('Cali'), city('Miami'), city('Bogotá'), city('Medellín'), ciudadesRed).map((hub) => hub.nombre), ['Bogotá', 'Medellín', 'Pereira', 'Cartagena'])
})

test('registra las frecuencias mínimas por ruta y sentido', () => {
  const capitals = ['Leticia', 'Medellín', 'Arauca', 'Barranquilla', 'Cartagena', 'Tunja', 'Manizales', 'Florencia', 'Yopal', 'Popayán', 'Valledupar', 'Quibdó', 'Montería', 'Bogotá', 'Inírida', 'San José del Guaviare', 'Neiva', 'Riohacha', 'Santa Marta', 'Villavicencio', 'Pasto', 'Cúcuta', 'Mocoa', 'Armenia', 'Pereira', 'San Andrés', 'Bucaramanga', 'Sincelejo', 'Ibagué', 'Cali', 'Mitú', 'Puerto Carreño']
  const fullNetwork: CiudadRed[] = [
    { id: 1, nombre: 'Bogotá', pais: 'Colombia', categoria: 'HUB_NACIONAL' },
    { id: 2, nombre: 'Medellín', pais: 'Colombia', categoria: 'HUB_INTERNACIONAL' },
    ...capitals.filter((name) => name !== 'Bogotá' && name !== 'Medellín').map((nombre, index) => ({ id: index + 3, nombre, pais: 'Colombia', categoria: ['Cali', 'Barranquilla', 'Bucaramanga', 'Pereira', 'San Andrés', 'Cartagena', 'Santa Marta'].includes(nombre) ? 'IMPORTANTE_TURISTICA' as const : 'SECUNDARIA' as const })),
    ...['Madrid', 'Londres', 'New York', 'Buenos Aires', 'Miami'].map((nombre, index) => ({ id: index + 50, nombre, pais: 'Exterior', categoria: 'INTERNACIONAL' as const, destinoInternacional: true })),
  ]
  const routes = generarRutasPermitidas(fullNetwork)
  const route = (origin: string, destination: string) => routes.find((item) => item.origenId === fullNetwork.find((city) => city.nombre === origin)!.id && item.destinoId === fullNetwork.find((city) => city.nombre === destination)!.id)!
  assert.equal(route('Bogotá', 'Cartagena').frecuenciaMinimaDiaria, 6)
  assert.equal(route('Cartagena', 'Bogotá').frecuenciaMinimaDiaria, 6)
  assert.equal(route('Cartagena', 'Santa Marta').frecuenciaMinimaDiaria, 3)
  assert.equal(route('Santa Marta', 'Cartagena').frecuenciaMinimaDiaria, 3)
  assert.equal(route('Yopal', 'Bogotá').frecuenciaMinimaDiaria, 2)
  assert.equal(route('Bogotá', 'Yopal').frecuenciaMinimaDiaria, 2)
  assert.equal(route('Bogotá', 'Miami').frecuenciaMinimaDiaria, 10)
  assert.equal(route('Miami', 'Bogotá').frecuenciaMinimaDiaria, 10)
  assert.equal(route('Medellín', 'Miami').frecuenciaMinimaDiaria, 4)
  assert.equal(route('Miami', 'Medellín').frecuenciaMinimaDiaria, 4)
  assert.equal(routes.reduce((sum, item) => sum + item.frecuenciaMinimaDiaria, 0), 3238)
  assert.equal(routes.some((item) => item.origenId === fullNetwork.find((city) => city.nombre === 'Barranquilla')!.id && item.destinoId === fullNetwork.find((city) => city.nombre === 'Miami')!.id), false)
  assert.ok(routes.filter((item) => item.tipo === 'INTERNACIONAL' && fullNetwork.find((city) => city.id === item.origenId)?.pais === 'Colombia').every((item) => ['Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena'].includes(fullNetwork.find((city) => city.id === item.origenId)!.nombre)))
})

test('arma Yopal → Bogotá → Sincelejo con escala de 60 a 360 minutos', () => {
  const at = (hour: number, minute = 0) => new Date(Date.UTC(2026, 11, 5, hour, minute))
  const flights = [
    { vueloId: 1, origenId: 10, destinoId: 1, salida: at(5), llegada: at(6, 30) },
    { vueloId: 2, origenId: 1, destinoId: 11, salida: at(7, 30), llegada: at(8, 30) },
  ]
  const valid = construirItinerariosEscala(10, 11, [1], flights)
  assert.equal(valid.length, 1)
  assert.equal(valid[0].esperaMinutos, 60)
  assert.equal(construirItinerariosEscala(10, 11, [1], flights, 61, 360).length, 0)
})

test('arma itinerarios internacionales con un tramo nacional y otro internacional', () => {
  const city = (name: string) => ciudadesRed.find((item) => item.nombre === name)!
  const at = (hour: number) => new Date(Date.UTC(2026, 11, 5, hour))
  const outward = [
    { vueloId: 10, origenId: city('Yopal').id, destinoId: city('Bogotá').id, salida: at(5), llegada: at(6) },
    { vueloId: 11, origenId: city('Bogotá').id, destinoId: city('Miami').id, salida: at(8), llegada: at(13) },
  ]
  const returning = [
    { vueloId: 12, origenId: city('Miami').id, destinoId: city('Bogotá').id, salida: at(5), llegada: at(10) },
    { vueloId: 13, origenId: city('Bogotá').id, destinoId: city('Yopal').id, salida: at(12), llegada: at(13) },
  ]
  assert.equal(construirItinerariosEscala(city('Yopal').id, city('Miami').id, [city('Bogotá').id], outward).length, 1)
  assert.equal(construirItinerariosEscala(city('Miami').id, city('Yopal').id, [city('Bogotá').id], returning).length, 1)
})

test('rechaza documento igual al teléfono', () => {
  const parsed = viajeroSchema.safeParse({ ...viajero, documento: '310 555 0142' })
  assert.equal(parsed.success, false)
  if (!parsed.success) assert.ok(parsed.error.issues.some((issue) => issue.path[0] === 'documento' && /diferente al teléfono/.test(issue.message)))
})

test('rechaza correo inválido con orientación en español', () => {
  const parsed = viajeroSchema.safeParse({ ...viajero, correo: 'no-es-correo' })
  assert.equal(parsed.success, false)
  if (!parsed.success) assert.match(parsed.error.issues.find((issue) => issue.path[0] === 'correo')?.message ?? '', /usuario@dominio\.com/)
})

test('rechaza una fecha de nacimiento imposible', () => {
  const parsed = operacionSchema.safeParse({ vueloId: 1, tipoTrayecto: 'UNICO', clase: 'ECONOMICA', viajeros: [{ ...viajero, fechaNacimiento: '2000-02-30' }] })
  assert.equal(parsed.success, false)
  if (!parsed.success) assert.ok(parsed.error.issues.some((issue) => issue.path.at(-1) === 'fechaNacimiento'))
})

test('no permite menores sin adulto y permite grupos con acompañante adulto', () => {
  const menor = { fechaNacimiento: '2012-10-01' }
  const adulto = { fechaNacimiento: '1990-05-20' }
  assert.equal(grupoTieneMenoresSinAdulto([menor], '2026-11-19'), true)
  assert.equal(grupoTieneMenoresSinAdulto([menor, adulto], '2026-11-19'), false)
  assert.equal(grupoTieneMenoresSinAdulto([adulto], '2026-11-19'), false)
})

test('calcula la mayoría de edad para la fecha de salida, no para la fecha actual', () => {
  const viajeroQueCumple18 = { fechaNacimiento: '2008-11-19' }
  assert.equal(grupoTieneMenoresSinAdulto([viajeroQueCumple18], '2026-11-18'), true)
  assert.equal(grupoTieneMenoresSinAdulto([viajeroQueCumple18], '2026-11-19'), false)
})

test('detecta viajeros duplicados al normalizar documento', () => {
  const parsed = operacionSchema.safeParse({
    vueloId: 1,
    tipoTrayecto: 'UNICO',
    clase: 'ECONOMICA',
    viajeros: [viajero, { ...viajero, documento: 'CC 1234-5678', telefono: '312 555 0101', telefonoContacto: '313 555 0101' }],
  })
  assert.equal(parsed.success, false)
  if (!parsed.success) assert.ok(parsed.error.issues.some((issue) => /se repite/.test(issue.message)))
})

test('rechaza trayectos incompletos o con regreso idéntico a la ida', () => {
  const base = { vueloId: 1, tipoTrayecto: 'COMPLETO', clase: 'ECONOMICA', viajeros: [viajero] }
  assert.equal(operacionSchema.safeParse(base).success, false)
  const sameFlight = operacionSchema.safeParse({ ...base, regresoId: 1 })
  assert.equal(sameFlight.success, false)
})
