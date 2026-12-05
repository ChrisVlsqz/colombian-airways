'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { and, eq, or, sql, like, ilike } from 'drizzle-orm'
import { hashPassword } from 'better-auth/crypto'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { randomBytes, createHash } from 'node:crypto'
import {
  account,
  cuentaFinanciera,
  intentoLogin,
  perfil,
  verification,
  user,
} from '@/lib/db/schema'
import { obtenerParametroNumerico, registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'
import {
  erroresDeZod,
  contrasenaSchema,
  registroSchema,
  valoresDeFormulario,
  type EstadoFormulario,
  PoliticaContrasena,
} from '@/lib/validacion'
import { crearOtp, eliminarOtp, enviarOtp, nuevoRetoOtp, verificarOtp } from '@/lib/otp'
import { limpiarEstadoVisitante, obtenerReservaPendiente, tieneIntencionReserva, vincularSesionVisitante } from '@/lib/visitor-session'
import { crearReservaPersistida } from '@/lib/reservas/operaciones'

export async function buscarDuplicados(datos: {
  email: string
  usuario: string
  tipoDocumento: string
  numeroDocumento: string
  excluirUserId?: string
}) {
  const errores: Record<string, string> = {}
  const usuarioNormalizado = datos.usuario.toLowerCase()

  const usuariosExistentes = await db
    .select({ id: user.id, email: user.email, username: user.username })
    .from(user)
    .where(or(eq(user.email, datos.email.toLowerCase()), eq(user.username, usuarioNormalizado)))

  for (const u of usuariosExistentes) {
    if (u.id === datos.excluirUserId) continue
    if (u.email.toLowerCase() === datos.email.toLowerCase()) errores.email = 'Este correo electrónico ya está registrado.'
    if (u.username === usuarioNormalizado) errores.usuario = 'Este nombre de usuario ya está en uso.'
  }

  const [conDocumento] = await db
    .select({ userId: perfil.userId })
    .from(perfil)
    .where(and(eq(perfil.tipoDocumento, datos.tipoDocumento), sql`upper(${perfil.numeroDocumento}) = upper(${datos.numeroDocumento})`))
    .limit(1)
  if (conDocumento && conDocumento.userId !== datos.excluirUserId) {
    errores.numeroDocumento = 'Este documento ya está registrado.'
  }

  return errores
}

/** HU-01: registro de cliente. User, credential, perfil y cuenta financiera se crean en una sola transacción. */
export async function registrarCliente(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDeFormulario(formData, ['contrasena', 'imagen'])
  const parsed = registroSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { errores: erroresDeZod(parsed.error), valores, mensaje: 'Revisa los campos marcados.' }
  }
  const d = parsed.data

  if (PoliticaContrasena.validarIdentificadores(d.contrasena, [d.usuario, d.numeroDocumento, d.email])) {
    return { errores: { contrasena: 'La contraseña no puede ser igual a tu usuario, documento o correo.' }, valores }
  }

  const duplicados = await buscarDuplicados({ email: d.email, usuario: d.usuario, tipoDocumento: d.tipoDocumento, numeroDocumento: d.numeroDocumento })
  if (Object.keys(duplicados).length > 0) {
    return { errores: duplicados, valores, mensaje: 'Algunos datos ya están registrados.' }
  }

  const userId = crypto.randomUUID()
  const hash = await hashPassword(d.contrasena)
  let otpChallenge = ''
  let otpCode = ''

  try {
    const otp = await db.transaction(async (tx) => {
      await tx.insert(user).values({
        id: userId,
        name: `${d.nombres} ${d.apellidos}`,
        email: d.email,
        image: d.imagen || null,
        username: d.usuario.toLowerCase(),
        displayUsername: d.usuario,
        role: 'cliente',
        // PENDIENTE_VERIFICACION is represented by inactive + unverified until the OTP is confirmed.
        active: false,
        emailVerified: false,
      })
      await tx.insert(account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: hash,
      })
      await tx.insert(perfil).values({
        userId,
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
      })
      await tx.insert(cuentaFinanciera).values({ userId })
      const challenge = nuevoRetoOtp()
      const otp = await crearOtp(tx, challenge, 'registro', userId, d.email, `${d.nombres} ${d.apellidos}`)
      return { challenge, code: otp.code }
    })
    otpChallenge = otp.challenge
    otpCode = otp.code
  } catch (error) {
    console.error('Error registrando cliente', error)
    return {
      valores,
      mensaje: 'No pudimos completar el registro. Intenta nuevamente en unos minutos.',
    }
  }
  try {
    await enviarOtp(d.email, `${d.nombres} ${d.apellidos}`, otpCode, 'registro')
  } catch (error) {
    console.error('Error enviando OTP de registro', error)
    await db.transaction(async (tx) => { await tx.delete(user).where(eq(user.id, userId)) })
    return { valores, mensaje: 'No pudimos enviar el código. Revisa el correo electrónico e inténtalo de nuevo.' }
  }
  await registrarActividad(userId, 'REGISTRO_PENDIENTE_VERIFICACION', `Usuario ${d.usuario}`)
  return { ok: true, mensaje: 'Te enviamos un código de verificación por correo.', valores: { otpChallenge } }
}

const otpFormSchema = z.object({
  challenge: z.string().regex(/^[a-f0-9]{64}$/, 'La solicitud de verificación no es válida. Inicia nuevamente el proceso.'),
  codigo: z.string().regex(/^\d{6}$/, 'Ingresa el código de 6 dígitos.'),
})

export async function verificarRegistroOtp(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const parsed = otpFormSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { errores: { codigo: 'Ingresa el código de 6 dígitos.' } }
  const result = await verificarOtp(parsed.data.challenge, parsed.data.codigo, 'registro')
  if (result.error) return { valores: { otpChallenge: parsed.data.challenge }, errores: { codigo: result.error } }
  const updated = await db.transaction(async (tx) => {
    const [consumido] = await tx.delete(verification).where(eq(verification.id, result.rowId)).returning({ id: verification.id })
    if (!consumido) return undefined
    const [row] = await tx.update(user).set({ active: true, emailVerified: true, updatedAt: new Date() })
      .where(and(eq(user.id, result.data.subjectId), eq(user.active, false))).returning({ id: user.id })
    return row
  })
  if (!updated) return { mensaje: 'Esta cuenta ya fue activada o cancelada. Inicia sesión o regístrate de nuevo.' }
  await registrarActividad(updated.id, 'REGISTRO_CLIENTE')
  try { await vincularSesionVisitante(updated.id) } catch (error) { console.error('No se pudo vincular la sesión visitante tras registro', error) }
  const intencionPendiente = await tieneIntencionReserva()
  return { ok: true, mensaje: 'Correo verificado. Ya puedes iniciar sesión.', ...(intencionPendiente ? { valores: { intencionReserva: '1' } } : {}) }
}

export async function reenviarOtpRegistro(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const challenge = String(formData.get('challenge') ?? '')
  if (!/^[a-f0-9]{64}$/.test(challenge)) return { mensaje: 'Inicia nuevamente el registro.' }
  const [row] = await db.select().from(verification).where(eq(verification.identifier, `otp:${challenge}`)).limit(1)
  if (!row) return { mensaje: 'Inicia nuevamente el registro.' }
  const payload = JSON.parse(row.value) as { purpose: string; subjectId: string; email: string; name: string }
  if (payload.purpose !== 'registro') return { mensaje: 'El código no corresponde a este proceso.' }
  const [pendingUser] = await db.select({ active: user.active }).from(user).where(eq(user.id, payload.subjectId)).limit(1)
  if (!pendingUser || pendingUser.active) return { mensaje: 'La cuenta ya no está pendiente de verificación.' }
  const next = await db.transaction(async (tx) => crearOtp(tx, challenge, 'registro', payload.subjectId, payload.email, payload.name))
  try {
    await enviarOtp(payload.email, payload.name, next.code, 'registro')
    return { ok: true, mensaje: 'Enviamos un nuevo código.', valores: { otpChallenge: challenge } }
  } catch (error) {
    console.error('Error reenviando OTP', error)
    return { valores: { otpChallenge: challenge }, mensaje: 'No pudimos enviar el código. Revisa el correo electrónico e inténtalo de nuevo.' }
  }
}

export async function cancelarRegistro(formData: FormData) {
  const challenge = String(formData.get('challenge') ?? '')
  if (/^[a-f0-9]{64}$/.test(challenge)) {
    const [row] = await db.select().from(verification).where(eq(verification.identifier, `otp:${challenge}`)).limit(1)
    if (row) {
      const payload = JSON.parse(row.value) as { purpose: string; subjectId: string }
      if (payload.purpose === 'registro') {
        await db.transaction(async (tx) => tx.delete(user).where(and(eq(user.id, payload.subjectId), eq(user.active, false))))
      }
    }
  }
  redirect('/registro?cancelado=1')
}

/** HU-02: inicio de sesión con usuario (o Id para root) y contraseña, con bloqueo tras intentos fallidos. */
export async function iniciarSesion(
  formData: FormData,
): Promise<{ success: boolean; message?: string; redirectTo?: string; inactive?: boolean }> {
  const usuario = String(formData.get('usuario') ?? '').trim()
  const contrasena = String(formData.get('contrasena') ?? '')
  const returnTo = String(formData.get('returnTo') ?? '')

  if (!usuario || !contrasena) {
    return {
      success: false,
      message: !usuario ? 'Ingresa tu usuario.' : 'Ingresa tu contraseña.',
    }
  }

  const identificador = usuario.toLowerCase()
  const [cuentaObjetivo] = await db.select({ id: user.id, active: user.active, email: user.email, username: user.username }).from(user)
    .where(or(ilike(user.email, identificador), ilike(user.username, identificador))).limit(1)
  const maxIntentos = await obtenerParametroNumerico('MAX_INTENTOS_LOGIN', 5)
  const minutosBloqueo = await obtenerParametroNumerico('MINUTOS_BLOQUEO_LOGIN', 15)

  const [intento] = await db
    .select()
    .from(intentoLogin)
    .where(eq(intentoLogin.identificador, identificador))
    .limit(1)

  if (intento?.bloqueadoHasta && intento.bloqueadoHasta > new Date()) {
    const segundosRestantes = Math.max(1, Math.ceil((intento.bloqueadoHasta.getTime() - Date.now()) / 1000))
    const minutosRestantes = Math.floor(segundosRestantes / 60)
    const segundosExtra = segundosRestantes % 60
    const tiempoRestante = minutosRestantes > 0
      ? `${minutosRestantes} min ${segundosExtra} s`
      : `${segundosExtra} s`
    return {
      success: false,
      message: `Cuenta bloqueada temporalmente por demasiados intentos fallidos. Podrás intentar de nuevo en ${tiempoRestante}.`,
    }
  }

  if (cuentaObjetivo && !cuentaObjetivo.active) {
    return { success: false, inactive: true, message: 'Tu cuenta de administrador ha sido desactivada por la administración Root. Ponte en contacto con el soporte técnico.' }
  }

  let userId: string | null = null
  try {
    const requestHeaders = await headers()
    try {
      if (cuentaObjetivo && !cuentaObjetivo.active) throw new Error('Cuenta inactiva')
      const resultado = cuentaObjetivo?.email.toLowerCase() === identificador
        ? await auth.api.signInEmail({ body: { email: identificador, password: contrasena }, headers: requestHeaders })
        : await auth.api.signInUsername({ body: { username: identificador, password: contrasena }, headers: requestHeaders })
      userId = resultado?.user?.id ?? null
    } catch {
      // HU-02: root is identified by its immutable Id, not a username.
      const [root] = await db.select({ id: user.id, email: user.email }).from(user)
        .where(and(eq(user.id, usuario), eq(user.role, 'root'))).limit(1)
      let rootAccount = root
      // RF-04: bootstrap the single root account from deployment secrets on first login.
      const rootId = process.env.ROOT_ID
      const rootInitialPassword = process.env.ROOT_INITIAL_PASSWORD
      if (!rootAccount && rootId && rootInitialPassword && usuario === rootId && contrasena === rootInitialPassword) {
        const email = `root-${encodeURIComponent(rootId)}@root.colombianairways.local`
        try {
          await db.transaction(async tx => {
            await tx.insert(user).values({ id: rootId, name: 'Root', email, role: 'root', mustChangePassword: true })
            await tx.insert(account).values({
              id: crypto.randomUUID(), accountId: rootId, providerId: 'credential', userId: rootId,
              password: await hashPassword(rootInitialPassword),
            })
          })
          rootAccount = { id: rootId, email }
        } catch {
          const [creado] = await db.select({ id: user.id, email: user.email }).from(user)
            .where(and(eq(user.id, rootId), eq(user.role, 'root'))).limit(1)
          rootAccount = creado
        }
      }
      if (rootAccount) {
        const resultado = await auth.api.signInEmail({
          body: { email: rootAccount.email, password: contrasena },
          headers: requestHeaders,
        })
        userId = resultado?.user?.id ?? null
      }
    }
  } catch {
    userId = null
  }

  if (!userId) {
    const intentos = (intento?.bloqueadoHasta ? 0 : (intento?.intentos ?? 0)) + 1
    const bloquear = intentos >= maxIntentos
    const bloqueadoHasta = bloquear ? new Date(Date.now() + minutosBloqueo * 60000) : null
    await db
      .insert(intentoLogin)
      .values({ identificador, intentos: bloquear ? 0 : intentos, bloqueadoHasta })
      .onConflictDoUpdate({
        target: intentoLogin.identificador,
        set: { intentos: bloquear ? 0 : intentos, bloqueadoHasta, updatedAt: new Date() },
      })
    if (bloquear) {
      await registrarActividad(null, 'BLOQUEO_LOGIN', `Identificador ${identificador}`)
      return {
        success: false,
        message: `Demasiados intentos fallidos. La cuenta se bloqueó por ${minutosBloqueo} minutos.`,
      }
    }
    const restantes = maxIntentos - intentos
    return {
      success: false,
      message: `Usuario o contraseña incorrectos. Te quedan ${restantes} intento${restantes === 1 ? '' : 's'}.`,
    }
  }

  await db.delete(intentoLogin).where(eq(intentoLogin.identificador, identificador))
  await registrarActividad(userId, 'INICIO_SESION')
  try { await vincularSesionVisitante(userId) } catch (error) { console.error('No se pudo vincular la sesión visitante', error) }

  const [datos] = await db
    .select({ role: user.role, mustChangePassword: user.mustChangePassword })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)

  if (datos?.role === 'root') {
    return { success: true, redirectTo: datos.mustChangePassword ? '/root/cambiar-contrasena' : '/root' }
  }
  if (datos?.role === 'administrador') {
    if (datos.mustChangePassword) return { success: true, redirectTo: '/perfil?cambiar-contrasena=1' }
    const [p] = await db
      .select({ completo: perfil.registroCompleto })
      .from(perfil)
      .where(eq(perfil.userId, userId))
      .limit(1)
    return { success: true, redirectTo: p?.completo ? '/admin/dashboard' : '/perfil?completar=1' }
  }
  if (datos?.role === 'cliente' && returnTo === '/check-in') return { success: true, redirectTo: '/check-in' }
  const pendiente = datos?.role === 'cliente' ? await obtenerReservaPendiente() : null
  if (pendiente) {
    try {
      const reserva = await crearReservaPersistida(userId, pendiente)
      try { await limpiarEstadoVisitante() } catch (error) { console.error('No se pudo limpiar la reserva temporal ya procesada', error) }
      return { success: true, redirectTo: `/reservar/confirmacion?reservaId=${reserva.id}` }
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No pudimos confirmar la reserva. Revisa los datos e inténtalo nuevamente.'
      return { success: true, redirectTo: `/reservar/${pendiente.vueloId}?error=${encodeURIComponent(mensaje)}` }
    }
  }
  return { success: true, redirectTo: '/' }
}

export async function recuperarContrasenaPorFechaNacimiento(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const token = String(formData.get('token') ?? '')
  if (token) {
    const nueva = String(formData.get('contrasena') ?? '')
    const confirmacion = String(formData.get('confirmacion') ?? '')
    const politica = contrasenaSchema.safeParse(nueva)
    if (!politica.success) return { errores: { contrasena: politica.error.issues[0].message }, valores: { token } }
    if (nueva.trim() !== confirmacion.trim()) return { errores: { confirmacion: 'Las contraseñas no coinciden.' }, valores: { token } }
    const [reset] = await db.select({ userId: verification.value }).from(verification)
      .where(eq(verification.identifier, `reset-password:${token}`)).limit(1)
    if (reset) {
      const [identidad] = await db.select({ username: user.username, email: user.email, numeroDocumento: perfil.numeroDocumento })
        .from(user).leftJoin(perfil, eq(perfil.userId, user.id)).where(eq(user.id, reset.userId)).limit(1)
      if (PoliticaContrasena.validarIdentificadores(politica.data, [identidad?.username, identidad?.numeroDocumento, identidad?.email])) {
        return { errores: { contrasena: 'La contraseña no puede ser igual a tu usuario, documento o correo.' }, valores: { token } }
      }
    }
    try {
      await auth.api.resetPassword({ body: { newPassword: politica.data, token } })
      return { ok: true, mensaje: 'Tu contraseña se actualizó y cerramos tus sesiones activas.' }
    } catch {
      return { mensaje: 'La autorización venció o ya fue utilizada. Inicia de nuevo la recuperación.', valores: { token } }
    }
  }

  const otpChallenge = String(formData.get('challenge') ?? '')
  if (otpChallenge) {
    if (formData.get('reenviar') === '1') {
      if (!/^[a-f0-9]{64}$/.test(otpChallenge)) return { mensaje: 'Inicia nuevamente la recuperación.' }
      const [row] = await db.select().from(verification).where(eq(verification.identifier, `otp:${otpChallenge}`)).limit(1)
      if (!row) return { mensaje: 'El código venció. Inicia nuevamente la recuperación.' }
      const payload = JSON.parse(row.value) as { purpose: string; subjectId: string; email: string; name: string }
      if (payload.purpose !== 'recuperacion') return { mensaje: 'El código no corresponde a este proceso.' }
      const nuevo = await db.transaction(async (tx) => crearOtp(tx, otpChallenge, 'recuperacion', payload.subjectId, payload.email, payload.name))
      try {
        await enviarOtp(payload.email, payload.name, nuevo.code, 'recuperacion')
        return { ok: true, mensaje: 'Enviamos un nuevo código.', valores: { otpChallenge } }
      } catch (error) {
        console.error('Error reenviando OTP de recuperación', error)
        return { valores: { otpChallenge }, mensaje: 'No pudimos enviar el código. Inténtalo de nuevo.' }
      }
    }
    const parsed = otpFormSchema.safeParse(Object.fromEntries(formData))
    if (!parsed.success) return { valores: { otpChallenge }, errores: { codigo: 'Ingresa el código de 6 dígitos.' } }
    const result = await verificarOtp(parsed.data.challenge, parsed.data.codigo, 'recuperacion')
    if (result.error) return { valores: { otpChallenge }, errores: { codigo: result.error } }
    const resetToken = randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 10 * 60_000)
    await db.transaction(async (tx) => {
      await tx.delete(verification).where(and(like(verification.identifier, 'reset-password:%'), eq(verification.value, result.data.subjectId)))
      await tx.insert(verification).values({ id: crypto.randomUUID(), identifier: `reset-password:${resetToken}`, value: result.data.subjectId, expiresAt })
      await tx.delete(verification).where(eq(verification.id, result.rowId))
    })
    return { ok: true, mensaje: 'Código validado. Define una contraseña nueva.', valores: { token: resetToken } }
  }

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const fechaNacimiento = String(formData.get('fechaNacimiento') ?? '')
  const valores = { email, fechaNacimiento }
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { errores: { email: 'Ingresa un correo electrónico válido.' }, valores }
  }
  const fechaParseada = new Date(`${fechaNacimiento}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento) || Number.isNaN(fechaParseada.getTime()) || fechaParseada.toISOString().slice(0, 10) !== fechaNacimiento) {
    return { errores: { fechaNacimiento: 'Ingresa una fecha de nacimiento válida.' }, valores }
  }

  try {
  const [cuenta] = await db.select({ id: user.id, name: user.name }).from(user)
    .where(eq(user.email, email)).limit(1)
  const claveLimite = cuenta
    ? `recuperacion:${cuenta.id}`
    : `recuperacion:${createHash('sha256').update(email).digest('hex')}`
  const maxIntentos = await obtenerParametroNumerico('MAX_INTENTOS_LOGIN', 5)
  const minutosBloqueo = await obtenerParametroNumerico('MINUTOS_BLOQUEO_LOGIN', 15)
  const [intento] = await db.select().from(intentoLogin)
    .where(eq(intentoLogin.identificador, claveLimite)).limit(1)
  const ahora = new Date()
  if (intento?.bloqueadoHasta && intento.bloqueadoHasta > ahora) {
    return { mensaje: 'No pudimos validar la información. Intenta de nuevo más tarde.' }
  }

  const [perfilCoincidente] = cuenta ? await db.select({ userId: perfil.userId })
    .from(perfil)
    .where(and(eq(perfil.userId, cuenta.id), eq(perfil.fechaNacimiento, fechaNacimiento)))
    .limit(1) : []

  if (!cuenta || !perfilCoincidente) {
    const intentos = (intento?.bloqueadoHasta ? 0 : (intento?.intentos ?? 0)) + 1
    const bloquear = intentos >= maxIntentos
    const bloqueadoHasta = bloquear ? new Date(Date.now() + minutosBloqueo * 60_000) : null
    await db.insert(intentoLogin).values({ identificador: claveLimite, intentos: bloquear ? 0 : intentos, bloqueadoHasta })
      .onConflictDoUpdate({
        target: intentoLogin.identificador,
        set: { intentos: bloquear ? 0 : intentos, bloqueadoHasta, updatedAt: new Date() },
      })
    return { mensaje: 'No pudimos validar la información. Revisa el correo y la fecha de nacimiento.', valores }
  }

  await db.delete(intentoLogin).where(eq(intentoLogin.identificador, claveLimite))
  const challenge = nuevoRetoOtp()
  const otp = await db.transaction(async (tx) => crearOtp(tx, challenge, 'recuperacion', cuenta.id, email, cuenta.name))
  try {
    await enviarOtp(email, cuenta.name, otp.code, 'recuperacion')
  } catch (error) {
    console.error('Error enviando OTP de recuperación', error)
    await eliminarOtp(challenge)
    return { mensaje: 'No pudimos enviar el código. Revisa el correo electrónico e inténtalo de nuevo.', valores }
  }
  return { ok: true, mensaje: 'Los datos coinciden. Revisa tu correo e ingresa el código de verificación.', valores: { otpChallenge: challenge } }
  } catch (error) {
    console.error('Error procesando la recuperación de contraseña', error)
    return { mensaje: 'No fue posible procesar la recuperación en este momento. Intenta de nuevo más tarde.', valores }
  }
}

/** HU-03: cierre de sesión. */
export async function cerrarSesion(motivo?: string) {
  const usuario = await obtenerUsuarioActual()
  try {
    await auth.api.signOut({ headers: await headers() })
  } catch (error) {
    console.error('Error cerrando sesión', error)
  }
  if (usuario) {
    await registrarActividad(
      usuario.id,
      motivo === 'inactividad' ? 'CIERRE_SESION_INACTIVIDAD' : 'CIERRE_SESION',
    )
  }
  redirect(motivo === 'inactividad' ? '/sesion-cerrada?motivo=inactividad' : '/sesion-cerrada')
}
