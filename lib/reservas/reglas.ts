import { z } from 'zod'

export const viajeroSchema = z.object({
  documento: z.string().trim().min(3, 'El documento debe tener al menos 3 caracteres.').max(30, 'El documento no puede superar 30 caracteres.').transform((value) => value.toUpperCase().replace(/[\s-]/g, '')),
  nombres: z.string().trim().min(2, 'Ingresa los nombres del viajero.').max(100, 'Los nombres no pueden superar 100 caracteres.'),
  apellidos: z.string().trim().min(2, 'Ingresa los apellidos del viajero.').max(100, 'Los apellidos no pueden superar 100 caracteres.'),
  fechaNacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa una fecha de nacimiento válida.'),
  genero: z.enum(['FEMENINO', 'MASCULINO', 'OTRO'], { message: 'Selecciona un género válido.' }),
  telefono: z.string().trim().min(7, 'El teléfono debe tener al menos 7 caracteres.').max(25, 'El teléfono no puede superar 25 caracteres.').regex(/^[+\d\s().-]+$/, 'El número de teléfono solo debe contener dígitos y caracteres válidos (+, -, espacios).'),
  correo: z.string().trim().email('Ingresa una dirección de correo electrónico válida (ej. usuario@dominio.com).').max(254, 'El correo no puede superar 254 caracteres.').transform((value) => value.toLowerCase()),
  nombreContacto: z.string().trim().min(2, 'Ingresa el nombre del contacto de emergencia.').max(120, 'El nombre del contacto no puede superar 120 caracteres.'),
  telefonoContacto: z.string().trim().min(7, 'El teléfono de emergencia debe tener al menos 7 caracteres.').max(25, 'El teléfono de emergencia no puede superar 25 caracteres.').regex(/^[+\d\s().-]+$/, 'El número de teléfono solo debe contener dígitos y caracteres válidos (+, -, espacios).'),
}).superRefine((traveler, ctx) => {
  const telefono = traveler.telefono.replace(/\D/g, '')
  const telefonoEmergencia = traveler.telefonoContacto.replace(/\D/g, '')
  const documento = traveler.documento.replace(/\W/g, '')
  if (telefono && telefono === telefonoEmergencia) {
    ctx.addIssue({ code: 'custom', path: ['telefonoContacto'], message: 'El teléfono de emergencia debe ser diferente al teléfono del viajero.' })
  }
  if (telefono && documento === telefono) {
    ctx.addIssue({ code: 'custom', path: ['documento'], message: 'El número de documento debe ser diferente al teléfono del viajero.' })
  }
})

export type ViajeroInput = z.infer<typeof viajeroSchema>

export const operacionSchema = z.object({
  vueloId: z.coerce.number().int().positive(),
  segmentoIds: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    if (typeof value === 'string') { try { return JSON.parse(value) } catch { return value } }
    return value
  }, z.array(z.coerce.number().int().positive()).min(1).max(2).optional()),
  regresoId: z.preprocess((value) => value === '' || value == null ? undefined : value, z.coerce.number().int().positive().optional()),
  regresoSegmentoIds: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    if (typeof value === 'string') { try { return JSON.parse(value) } catch { return value } }
    return value
  }, z.array(z.coerce.number().int().positive()).min(1).max(2).optional()),
  tipoTrayecto: z.enum(['UNICO', 'COMPLETO'], { message: 'Selecciona el tipo de trayecto.' }),
  clase: z.enum(['PRIMERA', 'ECONOMICA'], { message: 'Selecciona una clase válida.' }),
  promoId: z.preprocess((value) => value === '' || value == null ? undefined : value, z.coerce.number().int().positive().optional()),
  viajeros: z.array(viajeroSchema).min(1, 'Agrega al menos un viajero.').max(5, 'El máximo es 5 tiquetes por vuelo.'),
}).superRefine((data, ctx) => {
  if (data.segmentoIds && (data.segmentoIds[0] !== data.vueloId || new Set(data.segmentoIds).size !== data.segmentoIds.length)) ctx.addIssue({ code: 'custom', path: ['segmentoIds'], message: 'Los segmentos del itinerario no son válidos.' })
  if (data.regresoSegmentoIds && (new Set(data.regresoSegmentoIds).size !== data.regresoSegmentoIds.length || (data.regresoId && data.regresoSegmentoIds[0] !== data.regresoId))) ctx.addIssue({ code: 'custom', path: ['regresoSegmentoIds'], message: 'Los segmentos del regreso no son válidos.' })
  if (data.tipoTrayecto === 'UNICO' && (data.regresoId || data.regresoSegmentoIds)) ctx.addIssue({ code: 'custom', path: ['regresoId'], message: 'Elimina el vuelo de regreso o selecciona trayecto completo.' })
  if (data.tipoTrayecto === 'COMPLETO' && (!data.regresoId || data.regresoId === data.vueloId)) ctx.addIssue({ code: 'custom', path: ['regresoId'], message: 'Selecciona un vuelo de regreso válido.' })
  const seen = new Set<string>()
  data.viajeros.forEach((traveler, index) => {
    if (seen.has(traveler.documento)) ctx.addIssue({ code: 'custom', path: ['viajeros', index, 'documento'], message: `El documento ${traveler.documento} se repite en el grupo.` })
    seen.add(traveler.documento)
    if (!fechaNacimientoValida(traveler.fechaNacimiento)) {
      ctx.addIssue({ code: 'custom', path: ['viajeros', index, 'fechaNacimiento'], message: 'La fecha de nacimiento no es válida.' })
    }
  })
})

export type OperacionInput = z.infer<typeof operacionSchema>

function fechaNacimientoValida(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && date <= new Date()
}

function edadEnFecha(fechaNacimiento: string, fechaVuelo: string) {
  const [year, month, day] = fechaNacimiento.split('-').map(Number)
  const [flightYear, flightMonth, flightDay] = fechaVuelo.split('-').map(Number)
  return flightYear - year - (flightMonth < month || (flightMonth === month && flightDay < day) ? 1 : 0)
}

export function grupoTieneMenoresSinAdulto(viajeros: Pick<ViajeroInput, 'fechaNacimiento'>[], fechaVuelo: string) {
  const edades = viajeros.map((viajero) => edadEnFecha(viajero.fechaNacimiento, fechaVuelo))
  return edades.some((edad) => edad < 18) && !edades.some((edad) => edad >= 18)
}

export function reservaVencida(venceEn: Date | null, ahora = new Date()) {
  return venceEn !== null && venceEn <= ahora
}
