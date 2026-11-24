import assert from 'node:assert/strict'
import test from 'node:test'
import { formatearDuracionVuelo } from '../lib/duracion'
import { fechaHoyEnBogota } from '../lib/vuelos'
import { grupoTieneMenoresSinAdulto, operacionSchema, reservaVencida, viajeroSchema } from '../lib/reservas/reglas'
import { detectarFranquicia } from '../lib/finanzas/franquicias'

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
