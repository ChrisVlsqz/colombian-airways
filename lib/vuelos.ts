import { z } from 'zod'

export const esquemaProgramacionVuelo = z.object({
  tipo: z.enum(['NACIONAL', 'INTERNACIONAL']),
  fechaSalida: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa una fecha válida.'),
  horaSalida: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una hora válida.'),
  idCiudadOrigen: z.coerce.number().int().positive('Selecciona una ciudad de origen.'),
  idCiudadDestino: z.coerce.number().int().positive('Selecciona una ciudad de destino.'),
  duracionMinutos: z.coerce.number().int().positive('La duración debe ser mayor que cero.').max(2880, 'La duración no puede superar 48 horas.'),
  costoEconomica: z.coerce.number().finite().positive('El costo de clase económica debe ser mayor que cero.'),
  costoPrimera: z.coerce.number().finite().positive('El costo de primera clase debe ser mayor que cero.'),
  imagen: z.union([z.literal(''), z.string().trim().max(2000).refine((value) => /^\/api\/uploads\/vuelos\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(value) || /^https?:\/\//i.test(value), 'Carga una imagen válida.')]).optional(),
  programarRegreso: z.enum(['on']).optional(),
  fechaRegreso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa la fecha del regreso.').optional(),
  horaRegreso: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa la hora del regreso.').optional(),
}).superRefine((datos, contexto) => {
  if (datos.costoPrimera < datos.costoEconomica) {
    contexto.addIssue({
      code: 'custom',
      path: ['costoPrimera'],
      message: 'El costo de primera clase no puede ser inferior al de clase económica.',
    })
  }
})

export type CiudadRuta = {
  idCiudad: number
  nombre: string
  pais: string
  zonaHoraria: string
  esCapitalNacional: boolean
  esOrigenInternacional: boolean
  esDestinoInternacional: boolean
}

export function fechaHoyEnBogota(ahora = new Date()) {
  const values = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(ahora)
  const value = (key: string) => values.find((part) => part.type === key)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}

type PartesLocales = { anio: number; mes: number; dia: number; hora: number; minuto: number; segundo: number }

function partesLocales(valor: string): PartesLocales | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor)
  if (!m) return null
  const [, a, mth, d, h, min] = m
  const result = { anio: Number(a), mes: Number(mth), dia: Number(d), hora: Number(h), minuto: Number(min), segundo: 0 }
  const valid = new Date(Date.UTC(result.anio, result.mes - 1, result.dia, result.hora, result.minuto))
  return valid.getUTCFullYear() === result.anio && valid.getUTCMonth() + 1 === result.mes && valid.getUTCDate() === result.dia && result.hora < 24 && result.minuto < 60 ? result : null
}

function partesEnZona(fecha: Date, zona: string): PartesLocales {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(fecha)
  const valor = (clave: string) => Number(partes.find((p) => p.type === clave)?.value)
  return { anio: valor('year'), mes: valor('month'), dia: valor('day'), hora: valor('hour'), minuto: valor('minute'), segundo: valor('second') }
}

function mismaHora(a: PartesLocales, b: PartesLocales) {
  return a.anio === b.anio && a.mes === b.mes && a.dia === b.dia && a.hora === b.hora && a.minuto === b.minuto
}

/** Convierte una hora de pared del origen a un instante, rechazando horas inexistentes por DST. */
export function convertirHoraLocalAInstante(valor: string, zona: string): Date {
  const local = partesLocales(valor)
  if (!local) throw new Error('La fecha u hora de salida no es válida.')
  try { new Intl.DateTimeFormat('en', { timeZone: zona }) } catch { throw new Error('La ciudad seleccionada no tiene una zona horaria válida.') }
  const base = Date.UTC(local.anio, local.mes - 1, local.dia, local.hora, local.minuto)
  const candidatos: number[] = []
  // IANA offsets actuales están dentro de ±14 h. El paso de 15 min cubre las zonas vigentes.
  for (let offsetMin = -14 * 60; offsetMin <= 14 * 60; offsetMin += 15) {
    const candidato = new Date(base - offsetMin * 60_000)
    if (mismaHora(partesEnZona(candidato, zona), local)) candidatos.push(candidato.getTime())
  }
  if (!candidatos.length) throw new Error('La hora seleccionada no existe en esa zona por el cambio horario. Elige otra hora.')
  return new Date(Math.min(...candidatos))
}

export function convertirInstanteAHoraLocal(fecha: Date, zona: string): string {
  const p = partesEnZona(fecha, zona)
  return `${String(p.anio).padStart(4, '0')}-${String(p.mes).padStart(2, '0')}-${String(p.dia).padStart(2, '0')}T${String(p.hora).padStart(2, '0')}:${String(p.minuto).padStart(2, '0')}`
}

