'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, ilike, or } from 'drizzle-orm'
import { hashPassword } from 'better-auth/crypto'
import { randomInt } from 'node:crypto'
import { z } from 'zod'
import { db } from '@/lib/db'
import { account, session, user } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'
import { usuarioSchema, type EstadoFormulario } from '@/lib/validacion'
import { enviarClaveTemporalAdministrador } from '@/lib/smtp'

/** HU-06: root crea un administrador con usuario y contraseña inicial. */
export async function crearAdministrador(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  if (!sesion || sesion.rol !== 'root' || sesion.debeCambiarContrasena) {
    return { mensaje: 'No tienes permiso para realizar esta acción.' }
  }

  const valores = { usuario: String(formData.get('usuario') ?? ''), email: String(formData.get('email') ?? '') }
  const schema = z.object({
    usuario: usuarioSchema,
    email: z.string().trim().toLowerCase().max(254).email('Ingresa un correo electrónico válido.'),
  })
  const parsed = schema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    const errores: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? 'general')
      errores[field] ??= issue.message
    }
    return { errores, valores, mensaje: 'Revisa los datos del administrador.' }
  }

  const { usuario, email } = parsed.data
  const normalizado = usuario.toLowerCase()
  const [existente] = await db
    .select({ id: user.id, username: user.username, email: user.email })
    .from(user)
    .where(or(eq(user.username, normalizado), ilike(user.email, email)))
    .limit(1)
  if (existente) {
    return {
      errores: {
        ...(existente.username?.toLowerCase() === normalizado ? { usuario: 'El nombre de usuario ya está en uso.' } : {}),
        ...(existente.email.toLowerCase() === email ? { email: 'El correo ya está registrado.' } : {}),
      },
      valores,
      mensaje: 'Algunos datos ya están registrados.',
    }
  }

  const mayusculas = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const minusculas = 'abcdefghijkmnopqrstuvwxyz'
  const digitos = '23456789'
  const alfanumericos = mayusculas + minusculas + digitos
  const caracteres = [
    mayusculas[randomInt(mayusculas.length)],
    minusculas[randomInt(minusculas.length)],
    digitos[randomInt(digitos.length)],
    ...Array.from({ length: 13 }, () => alfanumericos[randomInt(alfanumericos.length)]),
  ]
  for (let i = caracteres.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[caracteres[i], caracteres[j]] = [caracteres[j], caracteres[i]]
  }
  const claveTemporal = caracteres.join('')
  const userId = crypto.randomUUID()
  const hash = await hashPassword(claveTemporal)
  try {
    await db.transaction(async (tx) => {
      await tx.insert(user).values({
        id: userId,
        name: usuario,
        email,
        emailVerified: true,
        username: normalizado,
        displayUsername: usuario,
        role: 'administrador',
        active: true,
        mustChangePassword: true,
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
    return { valores, mensaje: 'No se pudo crear la cuenta. Verifica que el usuario y el correo no estén registrados.' }
  }

  try {
    await enviarClaveTemporalAdministrador(email, usuario, claveTemporal)
  } catch (error) {
    console.error('Error enviando la clave temporal al administrador', error)
    await db.transaction(async (tx) => { await tx.delete(user).where(eq(user.id, userId)) })
    return { valores, mensaje: 'No se pudo enviar la clave temporal. Revisa el correo y vuelve a intentarlo.' }
  }

  try {
    await registrarActividad(sesion.id, 'CREAR_ADMINISTRADOR', `Administrador ${usuario}`)
  } catch (error) {
    console.error('No se pudo registrar la creación del administrador', error)
  }
  revalidatePath('/root')
  return { ok: true, mensaje: `Administrador "${usuario}" creado. Enviamos la clave temporal a su correo.` }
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
