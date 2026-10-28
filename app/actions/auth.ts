'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { and, eq, or, sql, like, ilike } from 'drizzle-orm'
import { hashPassword } from 'better-auth/crypto'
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
} from '@/lib/validacion'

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

  const duplicados = await buscarDuplicados({ email: d.email, usuario: d.usuario, tipoDocumento: d.tipoDocumento, numeroDocumento: d.numeroDocumento })
  if (Object.keys(duplicados).length > 0) {
    return { errores: duplicados, valores, mensaje: 'Algunos datos ya están registrados.' }
  }

  const userId = crypto.randomUUID()
  const hash = await hashPassword(d.contrasena)

  try {
    await db.transaction(async (tx) => {
      await tx.insert(user).values({
        id: userId,
        name: `${d.nombres} ${d.apellidos}`,
        email: d.email,
        image: d.imagen || null,
        username: d.usuario.toLowerCase(),
        displayUsername: d.usuario,
        role: 'cliente',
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
    })
  } catch (error) {
    console.error('Error registrando cliente', error)
    return {
      valores,
      mensaje: 'No pudimos completar el registro. Intenta nuevamente en unos minutos.',
    }
  }

  await registrarActividad(userId, 'REGISTRO_CLIENTE', `Usuario ${d.usuario}`)
  redirect('/iniciar-sesion?registro=ok')
}

/** HU-02: inicio de sesión con usuario (o Id para root) y contraseña, con bloqueo tras intentos fallidos. */
export async function iniciarSesion(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const usuario = String(formData.get('usuario') ?? '').trim()
  const contrasena = String(formData.get('contrasena') ?? '')
  const valores = { usuario }

  if (!usuario || !contrasena) {
    return {
      valores,
      errores: {
        ...(usuario ? {} : { usuario: 'Ingresa tu usuario.' }),
        ...(contrasena ? {} : { contrasena: 'Ingresa tu contraseña.' }),
      },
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
    const minutos = Math.ceil((intento.bloqueadoHasta.getTime() - Date.now()) / 60000)
    return {
      valores,
      mensaje: `Cuenta bloqueada temporalmente por intentos fallidos. Intenta de nuevo en ${minutos} minuto${minutos === 1 ? '' : 's'}.`,
    }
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
        valores,
        mensaje: `Demasiados intentos fallidos. La cuenta se bloqueó por ${minutosBloqueo} minutos.`,
      }
    }
    const restantes = maxIntentos - intentos
    return {
      valores,
      mensaje: `Usuario o contraseña incorrectos. Te quedan ${restantes} intento${restantes === 1 ? '' : 's'}.`,
    }
  }

  await db.delete(intentoLogin).where(eq(intentoLogin.identificador, identificador))
  await registrarActividad(userId, 'INICIO_SESION')

  const [datos] = await db
    .select({ role: user.role, mustChangePassword: user.mustChangePassword })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)

  if (datos?.role === 'root') {
    redirect(datos.mustChangePassword ? '/root/cambiar-contrasena' : '/root')
  }
  if (datos?.role === 'administrador') {
    const [p] = await db
      .select({ completo: perfil.registroCompleto })
      .from(perfil)
      .where(eq(perfil.userId, userId))
      .limit(1)
    redirect(p?.completo ? '/admin/mensajes' : '/perfil?completar=1')
  }
  redirect('/')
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
    if (nueva !== confirmacion) return { errores: { confirmacion: 'Las contraseñas no coinciden.' }, valores: { token } }
    try {
      await auth.api.resetPassword({ body: { newPassword: nueva, token } })
      return { ok: true, mensaje: 'Tu contraseña se actualizó y cerramos tus sesiones activas.' }
    } catch {
      return { mensaje: 'La autorización venció o ya fue utilizada. Inicia de nuevo la recuperación.', valores: { token } }
    }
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
  const [cuenta] = await db.select({ id: user.id }).from(user)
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
  const resetToken = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 10 * 60_000)
  await db.transaction(async (tx) => {
    await tx.delete(verification).where(and(like(verification.identifier, 'reset-password:%'), eq(verification.value, cuenta.id)))
    await tx.insert(verification).values({
      id: crypto.randomUUID(),
      identifier: `reset-password:${resetToken}`,
      value: cuenta.id,
      expiresAt,
    })
  })
  return { ok: true, mensaje: 'Los datos coinciden. Define una contraseña nueva.', valores: { token: resetToken } }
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
