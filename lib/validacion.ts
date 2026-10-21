import { z } from 'zod'

export const GENEROS = ['Femenino', 'Masculino', 'No binario', 'Prefiero no decirlo'] as const

export const MENSAJE_POLITICA_CONTRASENA =
  'La contraseña debe tener mínimo 8 caracteres e incluir letras y números.'

export const contrasenaSchema = z
  .string()
  .min(8, MENSAJE_POLITICA_CONTRASENA)
  .max(128, 'La contraseña es demasiado larga.')
  .regex(/[A-Za-z]/, MENSAJE_POLITICA_CONTRASENA)
  .regex(/\d/, MENSAJE_POLITICA_CONTRASENA)

export const usuarioSchema = z
  .string()
  .trim()
  .min(3, 'El usuario debe tener al menos 3 caracteres.')
  .max(30, 'El usuario debe tener máximo 30 caracteres.')
  .regex(/^[a-zA-Z0-9_.]+$/, 'Usa solo letras, números, puntos o guiones bajos.')

function edad(fecha: Date) {
  const hoy = new Date()
  let anios = hoy.getFullYear() - fecha.getFullYear()
  const m = hoy.getMonth() - fecha.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < fecha.getDate())) anios--
  return anios
}

const MAX_IMAGEN = 400_000

export const datosPersonalesSchema = z.object({
  dni: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z]{5,20}$/, 'Ingresa un DNI válido (5 a 20 caracteres alfanuméricos).'),
  nombres: z.string().trim().min(2, 'Ingresa tus nombres.').max(80),
  apellidos: z.string().trim().min(2, 'Ingresa tus apellidos.').max(80),
  fechaNacimiento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa una fecha válida.')
    .refine((v) => new Date(`${v}T00:00:00`) <= new Date(), {
      message: 'La fecha de nacimiento no puede ser futura.',
    })
    .refine((v) => edad(new Date(`${v}T00:00:00`)) >= 18, {
      message: 'Debes ser mayor de edad para registrarte.',
    }),
  lugarNacimiento: z.string().trim().min(2, 'Ingresa tu lugar de nacimiento.').max(120),
  direccionFacturacion: z
    .string()
    .trim()
    .min(5, 'Ingresa tu dirección de facturación.')
    .max(200),
  genero: z.enum(GENEROS, { message: 'Selecciona un género.' }),
  email: z.string().trim().toLowerCase().email('Ingresa un correo electrónico válido.'),
  imagen: z
    .string()
    .max(MAX_IMAGEN, 'La imagen es demasiado grande.')
    .refine((v) => v === '' || v.startsWith('data:image/'), 'Formato de imagen no válido.')
    .optional()
    .default(''),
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
