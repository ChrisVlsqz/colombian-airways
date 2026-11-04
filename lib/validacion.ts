import { z } from 'zod'

export const GENEROS = ['Femenino', 'Masculino', 'No binario', 'Prefiero no decirlo'] as const

export const MENSAJE_POLITICA_CONTRASENA =
  'La contraseña debe tener mínimo 8 caracteres e incluir letras y números.'

export const contrasenaSchema = z
  .string()
  .trim()
  .min(8, MENSAJE_POLITICA_CONTRASENA)
  .max(128, 'La contraseña es demasiado larga.')
  .regex(/^\S+$/, 'La contraseña no puede contener espacios en blanco.')
  .regex(/[A-Za-z]/, MENSAJE_POLITICA_CONTRASENA)
  .regex(/\d/, MENSAJE_POLITICA_CONTRASENA)

export class PoliticaContrasena {
  static validarIdentificadores(contrasena: string, identificadores: Array<string | null | undefined>) {
    const normalizada = contrasena.trim().toLocaleLowerCase('es-CO')
    return identificadores.some((identificador) => identificador?.trim().toLocaleLowerCase('es-CO') === normalizada)
  }
}

export const usuarioSchema = z
  .string()
  .trim()
  .min(3, 'El usuario debe tener al menos 3 caracteres.')
  .max(30, 'El usuario debe tener máximo 30 caracteres.')
  .regex(/^[a-zA-Z0-9_.]+$/, 'Usa solo letras, números, puntos o guiones bajos.')
  .transform((v) => v.toLowerCase())

function edad(fecha: string) {
  const [anioNacimiento, mesNacimiento, diaNacimiento] = fecha.split('-').map(Number)
  const hoy = new Date()
  let anios = hoy.getFullYear() - anioNacimiento
  const mesActual = hoy.getMonth() + 1
  if (mesActual < mesNacimiento || (mesActual === mesNacimiento && hoy.getDate() < diaNacimiento)) anios--
  return anios
}

function fechaCalendarioValida(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const [anio, mes, dia] = valor.split('-').map(Number)
  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
}

export function errorFechaNacimiento(valor: string) {
  if (!fechaCalendarioValida(valor)) return 'Ingresa una fecha de nacimiento válida.'
  const nacimiento = new Date(`${valor}T00:00:00`)
  const hoy = new Date()
  if (nacimiento > hoy) return 'La fecha de nacimiento no puede ser futura.'
  const anios = edad(valor)
  if (anios < 18) return 'Debes tener al menos 18 años para registrarte.'
  if (anios > 120) return 'La edad máxima permitida es de 120 años.'
  return null
}

const fechaNacimientoSchema = z.string().superRefine((fecha, ctx) => {
  const error = errorFechaNacimiento(fecha)
  if (error) ctx.addIssue({ code: 'custom', message: error })
})

const MAX_IMAGEN = 1_400_000
export const TIPOS_DOCUMENTO = ['CC', 'CE', 'NIT', 'PA'] as const
export const TIPOS_VIA = ['Calle', 'Carrera', 'Transversal', 'Diagonal', 'Avenida', 'Autopista', 'Bloque', 'Manzana', 'Vereda', 'Otra'] as const
export const PAISES = ['Colombia', 'Argentina', 'Brasil', 'Chile', 'Ecuador', 'España', 'Italia', 'Francia', 'Alemania', 'Estados Unidos', 'México', 'Panamá', 'Perú', 'Venezuela', 'Otro'] as const

export function normalizarNombre(valor: string) {
  const minusculas = valor.trim().toLocaleLowerCase('es-CO')
  return minusculas.replace(/[\p{L}]+/gu, (palabra, indice, texto) => {
    const excepciones = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'da', 'das', 'dos', 'van', 'von'])
    return indice > 0 && excepciones.has(palabra) ? palabra : palabra[0].toLocaleUpperCase('es-CO') + palabra.slice(1)
  })
}

export const datosPersonalesSchema = z.object({
  tipoDocumento: z.enum(TIPOS_DOCUMENTO, { message: 'Selecciona un tipo de documento.' }),
  numeroDocumento: z.string().trim().min(5).max(20),
  paisOrigen: z.string().trim().optional().default(''),
  departamento: z.string().trim().optional().default(''),
  municipio: z.string().trim().optional().default(''),
  nombres: z.string().trim().min(2, 'Ingresa tus nombres.').max(80).transform(normalizarNombre),
  apellidos: z.string().trim().min(2, 'Ingresa tus apellidos.').max(80).transform(normalizarNombre),
  fechaNacimiento: fechaNacimientoSchema,
  tipoVia: z.enum(TIPOS_VIA, { message: 'Selecciona el tipo de vía.' }),
  numeroVia: z.string().trim().min(1, 'Ingresa el número principal.').max(20),
  complementoVia: z.string().trim().max(40),
  direccionAdicional: z.string().trim().max(120),
  genero: z.enum(GENEROS, { message: 'Selecciona un género.' }),
  email: z.string().trim().toLowerCase().email('Ingresa un correo electrónico válido.'),
  imagen: z
    .string()
    .max(MAX_IMAGEN, 'La imagen es demasiado grande.')
    .refine((v) => v === '' || (() => {
      const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(v)
      if (!match || match[2].length * 3 / 4 > 1_000_000) return false
      const payload = match[2]
      return match[1].toLowerCase() === 'jpeg' ? payload.startsWith('/9j/') : match[1].toLowerCase() === 'png' ? payload.startsWith('iVBORw0KGgo') : payload.startsWith('UklGR')
    })(), 'La imagen debe ser JPG, PNG o WEBP válida y pesar 1 MB o menos.')
    .optional()
    .default(''),
})
  .superRefine((d, ctx) => {
    const valido = d.tipoDocumento === 'PA' ? /^[A-Za-z0-9]{5,20}$/.test(d.numeroDocumento) : /^\d{5,20}$/.test(d.numeroDocumento)
    if (!valido) ctx.addIssue({ code: 'custom', path: ['numeroDocumento'], message: d.tipoDocumento === 'PA' ? 'El pasaporte debe tener 5 a 20 caracteres alfanuméricos.' : 'El documento debe contener solo números (5 a 20 dígitos).' })
    if (d.tipoDocumento === 'PA' && !d.paisOrigen) ctx.addIssue({ code: 'custom', path: ['paisOrigen'], message: 'Selecciona el país de origen.' })
    if (d.tipoDocumento !== 'PA' && (!d.departamento || !d.municipio)) ctx.addIssue({ code: 'custom', path: ['municipio'], message: 'Selecciona el departamento y municipio.' })
  })

export const registroSchema = datosPersonalesSchema.extend({
  usuario: usuarioSchema,
  contrasena: contrasenaSchema,
  aceptaDatos: z.literal('on', { message: 'Debes aceptar el tratamiento de datos personales.' }),
})

export const perfilSchema = datosPersonalesSchema.extend({
  usuario: usuarioSchema,
})

export type ErroresCampo = Record<string, string>

export type EstadoFormulario = {
  ok?: boolean
  mensaje?: string
  errores?: ErroresCampo
  valores?: Record<string, string>
}

export function erroresDeZod(error: z.ZodError): ErroresCampo {
  const errores: ErroresCampo = {}
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? 'general')
    if (!errores[campo]) errores[campo] = issue.message
  }
  return errores
}

export function valoresDeFormulario(formData: FormData, excluir: string[] = []) {
  const valores: Record<string, string> = {}
  for (const [clave, valor] of formData.entries()) {
    if (typeof valor === 'string' && !excluir.includes(clave) && !clave.startsWith('$')) {
      valores[clave] = valor
    }
  }
  return valores
}
