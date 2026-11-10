'use server'

import { and, desc, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { noticia, vuelo } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'

const imagePath = /^\/api\/uploads\/noticias\/[0-9a-f-]{36}\.(jpg|png|webp)$/i
const noticiaSchema = z.object({
  titulo: z.string().trim().min(5, 'El título debe tener al menos 5 caracteres.').max(140, 'El título no puede superar 140 caracteres.'),
  contenido: z.string().trim().min(20, 'El contenido debe tener al menos 20 caracteres.').max(5000, 'El contenido no puede superar 5000 caracteres.'),
  imagen: z.union([z.literal(''), z.string().regex(imagePath, 'La imagen cargada no es válida.')]).optional(),
})

export type ResultadoNoticia = { success: boolean; message: string }

async function administrador() {
  const usuario = await obtenerUsuarioActual()
  if (!usuario || usuario.rol !== 'administrador' || usuario.debeCambiarContrasena) throw new Error('No tienes permiso para gestionar noticias.')
  return usuario
}

export async function crearNoticiaManual(formData: FormData): Promise<ResultadoNoticia> {
  try {
    const admin = await administrador()
    const raw = Object.fromEntries(formData.entries())
    const parsed = noticiaSchema.safeParse(raw)
    if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los datos de la noticia.' }
    const { titulo, contenido, imagen } = parsed.data
    const storedContent = imagen ? `[[SGTA_IMAGE:${imagen}]]\n${contenido}` : contenido
    await db.insert(noticia).values({ titulo, contenido: storedContent, tipo: 'GENERAL', activa: true })
    await registrarActividad(admin.id, 'NOTICIA_GENERAL_PUBLICADA', titulo)
    revalidatePath('/noticias'); revalidatePath('/noticias/promociones'); revalidatePath('/admin/noticias')
    return { success: true, message: 'La noticia se publicó correctamente.' }
  } catch (error) {
    console.error('Error creando noticia manual', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible publicar la noticia.' }
  }
}

export async function cambiarEstadoNoticia(id: number, activa: boolean): Promise<ResultadoNoticia> {
  try {
    const admin = await administrador()
    if (!Number.isSafeInteger(id) || id <= 0 || typeof activa !== 'boolean') return { success: false, message: 'La noticia seleccionada no es válida.' }
    const [updated] = await db.update(noticia).set({ activa })
      .where(eq(noticia.idNoticia, id)).returning({ id: noticia.idNoticia, titulo: noticia.titulo, tipo: noticia.tipo })
    if (!updated) return { success: false, message: 'No encontramos esa noticia.' }
    await registrarActividad(admin.id, activa ? 'NOTICIA_ACTIVADA' : 'NOTICIA_DESACTIVADA', `${updated.tipo}: ${updated.titulo}`)
    revalidatePath('/noticias'); revalidatePath('/noticias/promociones'); revalidatePath('/admin/noticias')
    return { success: true, message: activa ? 'La noticia está publicada.' : 'La noticia se desactivó.' }
  } catch (error) {
    console.error('Error cambiando noticia', error)
    return { success: false, message: 'No fue posible actualizar la noticia.' }
  }
}

export async function listarNoticiasAdmin() {
  await administrador()
  return db.select({ noticia, fechaVuelo: vuelo.fechaSalida, horaVuelo: vuelo.horaSalida, codigoVuelo: vuelo.codigoVuelo })
    .from(noticia).leftJoin(vuelo, eq(vuelo.idVuelo, noticia.idVuelo))
    .where(eq(noticia.activa, true)).orderBy(desc(noticia.createdAt)).limit(500)
}
