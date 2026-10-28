'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { cuentaFinanciera, perfil, user } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'
import { buscarDuplicados } from '@/app/actions/auth'
import {
  contrasenaSchema,
  erroresDeZod,
  perfilSchema,
  valoresDeFormulario,
  type EstadoFormulario,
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
          email: d.email,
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

  await registrarActividad(
    sesion.id,
    completabaRegistro && sesion.rol === 'administrador' ? 'REGISTRO_ADMIN_COMPLETADO' : 'PERFIL_ACTUALIZADO',
  )
  revalidatePath('/', 'layout')
  return { ok: true, mensaje: 'Tus datos se guardaron correctamente.' }
}

/** HU-04 (cambio de contraseña desde perfil) y HU-05 (root cambia contraseña). */
export async function cambiarContrasena(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  if (!sesion) return { mensaje: 'Tu sesión expiró. Inicia sesión nuevamente.' }

  const actual = String(formData.get('contrasenaActual') ?? '')
  const nueva = String(formData.get('contrasenaNueva') ?? '')
  const confirmacion = String(formData.get('contrasenaConfirmacion') ?? '')

  const errores: Record<string, string> = {}
  if (!actual) errores.contrasenaActual = 'Ingresa tu contraseña actual.'
  const politica = contrasenaSchema.safeParse(nueva)
  if (!politica.success) errores.contrasenaNueva = politica.error.issues[0].message
  if (nueva !== confirmacion) errores.contrasenaConfirmacion = 'Las contraseñas no coinciden.'
  if (actual && nueva && actual === nueva) {
    errores.contrasenaNueva = 'La nueva contraseña debe ser diferente a la actual.'
  }
  if (Object.keys(errores).length > 0) return { errores }

  try {
    await auth.api.changePassword({
      body: { currentPassword: actual, newPassword: nueva, revokeOtherSessions: true },
      headers: await headers(),
    })
  } catch {
    return { errores: { contrasenaActual: 'La contraseña actual no es correcta.' } }
  }

  const eraCambioObligatorio = sesion.debeCambiarContrasena
  if (eraCambioObligatorio) {
    await db.update(user).set({ mustChangePassword: false }).where(eq(user.id, sesion.id))
  }
  await registrarActividad(sesion.id, 'CAMBIO_CONTRASENA')

  if (sesion.rol === 'root' && eraCambioObligatorio) {
    redirect('/root?contrasena=ok')
  }
  return { ok: true, mensaje: 'Tu contraseña se actualizó correctamente.' }
}
