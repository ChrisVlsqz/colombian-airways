'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { cuentaFinanciera, perfil, user, verification } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'
import { crearOtp, enviarOtp, nuevoRetoOtp, verificarOtp } from '@/lib/otp'
import { buscarDuplicados } from '@/app/actions/auth'
import {
  contrasenaSchema,
  erroresDeZod,
  perfilSchema,
  valoresDeFormulario,
  type EstadoFormulario,
  PoliticaContrasena,
} from '@/lib/validacion'

/** HU-04 (editar perfil) y HU-07 (administrador completa su registro). */
export async function actualizarPerfil(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  if (!sesion || sesion.rol === 'root') {
    return { mensaje: 'No tienes permiso para realizar esta acción.' }
  }

  const valores = valoresDeFormulario(formData, ['imagen'])
  const parsed = perfilSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { errores: erroresDeZod(parsed.error), valores, mensaje: 'Revisa los campos marcados.' }
  }
  const d = parsed.data

  const duplicados = await buscarDuplicados({
    email: d.email,
    usuario: d.usuario,
    tipoDocumento: d.tipoDocumento,
    numeroDocumento: d.numeroDocumento,
    excluirUserId: sesion.id,
  })
  if (Object.keys(duplicados).length > 0) {
    return { errores: duplicados, valores, mensaje: 'Algunos datos ya están registrados.' }
  }

  const quitarImagen = formData.get('quitarImagen') === '1'
  const [existente] = await db
    .select({ completo: perfil.registroCompleto })
    .from(perfil)
    .where(eq(perfil.userId, sesion.id))
    .limit(1)
  const completabaRegistro = !existente?.completo

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(user)
        .set({
          name: `${d.nombres} ${d.apellidos}`,
          ...(d.email.toLowerCase() === sesion.email.toLowerCase() ? { email: d.email } : {}),
          username: d.usuario.toLowerCase(),
          displayUsername: d.usuario,
          ...(d.imagen ? { image: d.imagen } : quitarImagen ? { image: null } : {}),
          updatedAt: new Date(),
        })
        .where(eq(user.id, sesion.id))

      const datosPerfil = {
        tipoDocumento: d.tipoDocumento,
        numeroDocumento: d.numeroDocumento,
        paisOrigen: d.paisOrigen || null,
        departamento: d.departamento || null,
        municipio: d.municipio || null,
        nombres: d.nombres,
        apellidos: d.apellidos,
        fechaNacimiento: d.fechaNacimiento,
        tipoVia: d.tipoVia,
        numeroVia: d.numeroVia,
        complementoVia: d.complementoVia || null,
        direccionAdicional: d.direccionAdicional || null,
        genero: d.genero,
        aceptaTratamientoDatos: true,
        registroCompleto: true,
        updatedAt: new Date(),
      }
      await tx
        .insert(perfil)
        .values({ userId: sesion.id, ...datosPerfil })
        .onConflictDoUpdate({ target: perfil.userId, set: datosPerfil })

      if (sesion.rol === 'cliente') {
        await tx.insert(cuentaFinanciera).values({ userId: sesion.id }).onConflictDoNothing()
      }
    })
  } catch (error) {
    console.error('Error actualizando perfil', error)
    return { valores, mensaje: 'No pudimos guardar los cambios. Intenta nuevamente.' }
  }

  if (d.email.toLowerCase() !== sesion.email.toLowerCase()) {
    const challenge = nuevoRetoOtp()
    const otp = await db.transaction(async (tx) => crearOtp(tx, challenge, 'cambio-correo', sesion.id, d.email, `${d.nombres} ${d.apellidos}`))
    try {
      await enviarOtp(d.email, `${d.nombres} ${d.apellidos}`, otp.code, 'cambio-correo')
    } catch (error) {
      console.error('Error enviando OTP de cambio de correo', error)
      return { ok: true, mensaje: 'El perfil se guardó, pero no pudimos enviar el código al nuevo correo. Solicita otro código desde el perfil.', valores: { otpChallenge: challenge } }
    }
    await registrarActividad(sesion.id, 'CAMBIO_CORREO_PENDIENTE')
    return { ok: true, mensaje: 'El perfil se guardó. Confirma el nuevo correo con el código enviado.', valores: { otpChallenge: challenge } }
  }

  await registrarActividad(
    sesion.id,
    completabaRegistro && sesion.rol === 'administrador' ? 'REGISTRO_ADMIN_COMPLETADO' : 'PERFIL_ACTUALIZADO',
  )
  revalidatePath('/', 'layout')
  return { ok: true, mensaje: 'Tus datos se guardaron correctamente.' }
}

export async function confirmarCambioCorreo(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  if (!sesion || sesion.rol === 'root') return { mensaje: 'No tienes permiso para realizar esta acción.' }
  const parsed = z.object({
    challenge: z.string().regex(/^[a-f0-9]{64}$/, 'La solicitud de verificación no es válida. Inicia nuevamente el proceso.'),
    codigo: z.string().regex(/^\d{6}$/, 'Ingresa el código de 6 dígitos.'),
  }).safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { errores: { codigo: 'Ingresa el código de 6 dígitos.' } }
  const result = await verificarOtp(parsed.data.challenge, parsed.data.codigo, 'cambio-correo')
  if (result.error) return { valores: { otpChallenge: parsed.data.challenge }, errores: { codigo: result.error } }
  if (result.data.subjectId !== sesion.id) return { mensaje: 'El código no corresponde a tu cuenta.' }
  const actualizada = await db.transaction(async (tx) => {
    const [consumido] = await tx.delete(verification).where(eq(verification.id, result.rowId)).returning({ id: verification.id })
    if (!consumido) return false
    await tx.update(user).set({ email: result.data.email, emailVerified: true, updatedAt: new Date() }).where(eq(user.id, sesion.id))
    return true
  })
  if (!actualizada) return { mensaje: 'El código ya fue utilizado. Solicita uno nuevo.' }
  await registrarActividad(sesion.id, 'CORREO_ACTUALIZADO')
  revalidatePath('/perfil')
  return { ok: true, mensaje: 'El nuevo correo quedó verificado.' }
}

export async function reenviarOtpCambioCorreo(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  const challenge = String(formData.get('challenge') ?? '')
  if (!sesion || !/^[a-f0-9]{64}$/.test(challenge)) return { mensaje: 'Inicia nuevamente el cambio de correo.' }
  const [row] = await db.select().from(verification).where(eq(verification.identifier, `otp:${challenge}`)).limit(1)
  if (!row) return { mensaje: 'Inicia nuevamente el cambio de correo.' }
  const payload = JSON.parse(row.value) as { purpose: string; subjectId: string; email: string; name: string }
  if (payload.purpose !== 'cambio-correo' || payload.subjectId !== sesion.id) return { mensaje: 'El código no corresponde a tu cuenta.' }
  const nuevo = await db.transaction(async (tx) => crearOtp(tx, challenge, 'cambio-correo', sesion.id, payload.email, payload.name))
  try {
    await enviarOtp(payload.email, payload.name, nuevo.code, 'cambio-correo')
    return { ok: true, mensaje: 'Enviamos un nuevo código.', valores: { otpChallenge: challenge } }
  } catch (error) {
    console.error('Error reenviando OTP de cambio de correo', error)
    return { valores: { otpChallenge: challenge }, mensaje: 'No pudimos enviar el código. Inténtalo de nuevo.' }
  }
}

export type ResultadoCambioContrasena = {
  success: boolean
  message: string
  errors?: Record<string, string>
  redirectTo?: string
}

/** HU-04 (cambio de contraseña desde perfil) y HU-05 (root cambia contraseña). */
export async function cambiarContrasena(formData: FormData): Promise<ResultadoCambioContrasena> {
  const sesion = await obtenerUsuarioActual()
  if (!sesion) return { success: false, message: 'Tu sesión expiró. Inicia sesión nuevamente.' }

  const actual = String(formData.get('contrasenaActual') ?? '')
  const nueva = String(formData.get('contrasenaNueva') ?? '')
  const confirmacion = String(formData.get('contrasenaConfirmacion') ?? '')

  const errores: Record<string, string> = {}
  if (!actual) errores.contrasenaActual = 'Ingresa tu contraseña actual.'
  const politica = contrasenaSchema.safeParse(nueva)
  if (!politica.success) errores.contrasenaNueva = politica.error.issues[0].message
  if (nueva.trim() !== confirmacion.trim()) errores.contrasenaConfirmacion = 'Las contraseñas no coinciden.'
  if (politica.success) {
    const [identidad] = await db.select({ username: user.username, email: user.email, numeroDocumento: perfil.numeroDocumento })
      .from(user).leftJoin(perfil, eq(perfil.userId, user.id)).where(eq(user.id, sesion.id)).limit(1)
    if (PoliticaContrasena.validarIdentificadores(politica.data, [identidad?.username, identidad?.numeroDocumento, identidad?.email])) {
      errores.contrasenaNueva = 'La contraseña no puede ser igual a tu usuario, documento o correo.'
    }
  }
  if (actual && nueva && actual === nueva) {
    errores.contrasenaNueva = 'La nueva contraseña debe ser diferente a la actual.'
  }
  if (Object.keys(errores).length > 0) {
    return { success: false, message: Object.values(errores)[0], errors: errores }
  }

  try {
    await auth.api.changePassword({
      body: { currentPassword: actual, newPassword: politica.success ? politica.data : nueva.trim(), revokeOtherSessions: true },
      headers: await headers(),
    })
  } catch {
    const mensaje = 'La contraseña actual no es correcta.'
    return { success: false, message: mensaje, errors: { contrasenaActual: mensaje } }
  }

  const eraCambioObligatorio = sesion.debeCambiarContrasena
  if (eraCambioObligatorio) {
    await db.update(user).set({ mustChangePassword: false }).where(eq(user.id, sesion.id))
  }
  try {
    await registrarActividad(sesion.id, 'CAMBIO_CONTRASENA')
  } catch (error) {
    console.error('La contraseña se cambió, pero no se pudo registrar la actividad', error)
  }

  if (sesion.rol !== 'root') {
    try {
      await auth.api.signOut({ headers: await headers() })
    } catch (error) {
      // The client still performs logout and a hard navigation if this cookie cleanup fails.
      console.error('No se pudo limpiar la cookie tras cambiar la contraseña', error)
    }
  }

  return {
    success: true,
    message: 'Contraseña actualizada',
    ...(sesion.rol === 'root' && eraCambioObligatorio ? { redirectTo: '/root?contrasena=ok' } : {}),
  }
}
