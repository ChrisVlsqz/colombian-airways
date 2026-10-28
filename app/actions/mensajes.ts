'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { mensaje, user } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'
import type { EstadoFormulario } from '@/lib/validacion'

const MAX_MENSAJE = 2000

function validarTexto(texto: string) {
  if (!texto.trim()) return 'Escribe un mensaje antes de enviarlo.'
  if (texto.length > MAX_MENSAJE) return `El mensaje no puede superar ${MAX_MENSAJE} caracteres.`
  return null
}

/** HU-35: cliente envía un mensaje a los administradores. */
export async function enviarMensajeCliente(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  const texto = String(formData.get('texto') ?? '')
  if (!sesion || sesion.rol !== 'cliente') {
    return { mensaje: 'Solo los clientes pueden enviar mensajes.', valores: { texto } }
  }
  const error = validarTexto(texto)
  if (error) return { errores: { texto: error }, valores: { texto } }

  try {
    await db.insert(mensaje).values({
      clienteId: sesion.id,
      remitenteId: sesion.id,
      destinatarioId: null,
      texto: texto.trim(),
    })
  } catch (e) {
    console.error('Error enviando mensaje', e)
    return { mensaje: 'No se pudo enviar el mensaje. Intenta nuevamente.', valores: { texto } }
  }

  await registrarActividad(sesion.id, 'MENSAJE_ENVIADO')
  revalidatePath('/mensajes')
  revalidatePath('/admin/mensajes')
  return { ok: true, mensaje: 'Tu mensaje fue enviado y quedó registrado en la conversación.' }
}

/** HU-35: administrador responde a la conversación de un cliente. */
export async function responderMensaje(
  _prev: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const sesion = await obtenerUsuarioActual()
  const texto = String(formData.get('texto') ?? '')
  const clienteId = String(formData.get('clienteId') ?? '')
  if (!sesion || sesion.rol !== 'administrador') {
    return { mensaje: 'Solo los administradores pueden responder.', valores: { texto } }
  }
  const error = validarTexto(texto)
  if (error) return { errores: { texto: error }, valores: { texto } }

  const [cliente] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, clienteId), eq(user.role, 'cliente')))
    .limit(1)
  if (!cliente) return { mensaje: 'La conversación no existe.', valores: { texto } }

  try {
    await db.insert(mensaje).values({
      clienteId,
      remitenteId: sesion.id,
      destinatarioId: clienteId,
      texto: texto.trim(),
    })
  } catch (e) {
    console.error('Error respondiendo mensaje', e)
    return { mensaje: 'No se pudo enviar la respuesta. Intenta nuevamente.', valores: { texto } }
  }

  await registrarActividad(sesion.id, 'MENSAJE_RESPONDIDO', `Cliente ${clienteId}`)
  revalidatePath('/admin/mensajes')
  revalidatePath('/mensajes')
  return { ok: true }
}
