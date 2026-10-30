'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { hashPassword } from 'better-auth/crypto'
import { db } from '@/lib/db'
import { account, session, user } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'
import { contrasenaSchema, usuarioSchema, type EstadoFormulario, PoliticaContrasena } from '@/lib/validacion'

/** HU-06: root crea un administrador con usuario y contraseña inicial. */
export async function crearAdministrador(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  if (!sesion || sesion.rol !== 'root' || sesion.debeCambiarContrasena) {
    return { mensaje: 'No tienes permiso para realizar esta acción.' }
  }

  const usuarioCrudo = String(formData.get('usuario') ?? '')
  const contrasena = String(formData.get('contrasena') ?? '')
  const valores = { usuario: usuarioCrudo }

  const errores: Record<string, string> = {}
  const u = usuarioSchema.safeParse(usuarioCrudo)
  if (!u.success) errores.usuario = u.error.issues[0].message
  const c = contrasenaSchema.safeParse(contrasena)
  if (!c.success) errores.contrasena = c.error.issues[0].message
  if (!u.success || !c.success) return { errores, valores }

  const usuario = u.data
  if (PoliticaContrasena.validarIdentificadores(c.data, [usuario])) {
    return { errores: { contrasena: 'La contraseña no puede ser igual al nombre de usuario.' }, valores }
  }
  const normalizado = usuario.toLowerCase()
  const [existente] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.username, normalizado))
    .limit(1)
  if (existente) {
    return { errores: { usuario: 'Este nombre de usuario ya existe.' }, valores }
  }

  const userId = crypto.randomUUID()
  const hash = await hashPassword(c.data)
  try {
    await db.transaction(async (tx) => {
      await tx.insert(user).values({
        id: userId,
        name: usuario,
        // Placeholder until the administrator completes registration (HU-07).
        email: `${normalizado}@admin.colombianairways.local`,
        username: normalizado,
        displayUsername: usuario,
        role: 'administrador',
      })
      await tx.insert(account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: hash,
      })
    })
  } catch (error) {
    console.error('Error creando administrador', error)
    return { valores, mensaje: 'No se pudo crear el administrador. Intenta nuevamente.' }
  }

  await registrarActividad(sesion.id, 'CREAR_ADMINISTRADOR', `Administrador ${usuario}`)
  revalidatePath('/root')
  return { ok: true, mensaje: `Administrador "${usuario}" creado correctamente.` }
}

export async function cambiarEstadoAdministrador(formData: FormData) {
  const sesion = await obtenerUsuarioActual()
  if (!sesion || sesion.rol !== 'root' || sesion.debeCambiarContrasena) return
  const id = String(formData.get('id') ?? '')
  const activo = String(formData.get('activo') ?? '') === 'true'
  const [admin] = await db.select({ id: user.id, active: user.active }).from(user)
    .where(and(eq(user.id, id), eq(user.role, 'administrador'))).limit(1)
  if (!admin) return
  await db.update(user).set({ active: activo, updatedAt: new Date() }).where(eq(user.id, id))
  if (!activo) await db.delete(session).where(eq(session.userId, id))
  await registrarActividad(sesion.id, activo ? 'ACTIVAR_ADMINISTRADOR' : 'DESACTIVAR_ADMINISTRADOR', id)
  revalidatePath('/root')
}
