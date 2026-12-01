import { and, eq } from 'drizzle-orm'
import { obtenerUsuarioActual } from '@/lib/session'
import { db } from '@/lib/db'
import { ciudad } from '@/lib/db/schema'
import { registrarAuditoriaAdmin } from '@/lib/auditoria-admin'
import { createAdminStorageClient } from '@/lib/supabase-admin-storage'

export const runtime = 'nodejs'
const MAX_BYTES = 5 * 1024 * 1024
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

function validarFirma(bytes: Uint8Array, mime: string) {
  if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (mime === 'image/png') return bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10'
  if (mime === 'image/webp') return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  return false
}

function storagePath(url: string | null) {
  const marker = '/storage/v1/object/public/destinos/'
  const index = url?.indexOf(marker) ?? -1
  return index < 0 ? null : decodeURIComponent(url!.slice(index + marker.length))
}

export async function POST(request: Request) {
  try {
    const admin = await obtenerUsuarioActual()
    if (!admin || admin.rol !== 'administrador' || admin.debeCambiarContrasena) return Response.json({ success: false, message: 'No tienes permiso para administrar destinos.' }, { status: 401 })
    const form = await request.formData()
    const idCiudad = Number(form.get('idCiudad'))
    const file = form.get('imagen')
    if (!Number.isSafeInteger(idCiudad) || idCiudad <= 0) return Response.json({ success: false, message: 'Selecciona una ciudad válida.' }, { status: 400 })
    if (!(file instanceof File)) return Response.json({ success: false, message: 'Selecciona una imagen.' }, { status: 400 })
    const extension = EXTENSIONS[file.type]
    if (!extension || file.size < 1 || file.size > MAX_BYTES) return Response.json({ success: false, message: 'Usa JPG, PNG o WEBP de máximo 5 MB.' }, { status: 400 })
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (!validarFirma(bytes, file.type)) return Response.json({ success: false, message: 'El archivo no coincide con el formato declarado.' }, { status: 400 })
    const [city] = await db.select().from(ciudad).where(eq(ciudad.idCiudad, idCiudad)).limit(1)
    if (!city) return Response.json({ success: false, message: 'No encontramos esa ciudad.' }, { status: 404 })

    const storage = createAdminStorageClient()
    const path = `${idCiudad}.${extension}`
    const { error: uploadError } = await storage.storage.from('destinos').upload(path, bytes, { contentType: file.type, upsert: true, cacheControl: '3600' })
    if (uploadError) throw uploadError
    const { data } = storage.storage.from('destinos').getPublicUrl(path)
    const [updated] = await db.update(ciudad).set({ imagenUrl: data.publicUrl }).where(eq(ciudad.idCiudad, idCiudad)).returning({ id: ciudad.idCiudad, imagenUrl: ciudad.imagenUrl })
    const oldPath = storagePath(city.imagenUrl)
    if (oldPath && oldPath !== path) await storage.storage.from('destinos').remove([oldPath])
    try { await registrarAuditoriaAdmin({ admin, accion: 'EDITAR_IMAGEN', modulo: 'CONFIGURACION', entidad: 'destino', registroId: idCiudad, anteriores: { imagenUrl: city.imagenUrl }, nuevos: { ciudad: city.nombre, imagenUrl: updated.imagenUrl } }) }
    catch (error) { console.error('No se pudo registrar el cambio de imagen del destino', error) }
    return Response.json({ success: true, imageUrl: data.publicUrl, message: `Imagen de ${city.nombre} actualizada.` })
  } catch (error) {
    console.error('Error actualizando imagen de destino', error)
    return Response.json({ success: false, message: error instanceof Error ? error.message : 'No fue posible actualizar la imagen del destino.' }, { status: 500 })
  }
}
