import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { obtenerUsuarioActual } from '@/lib/session'

const MAX_BYTES = 5 * 1024 * 1024
const MIME_EXTENSION: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
export const runtime = 'nodejs'

function validarFirma(bytes: Uint8Array, mime: string) {
  if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (mime === 'image/png') return bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10'
  if (mime === 'image/webp') return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  return false
}

export async function POST(request: Request) {
  try {
    const usuario = await obtenerUsuarioActual()
    if (!usuario || usuario.rol !== 'administrador' || usuario.debeCambiarContrasena) {
      return Response.json({ success: false, message: 'No tienes permiso para cargar imágenes.' }, { status: 401 })
    }
    const form = await request.formData()
    const categoria = form.get('categoria') === 'noticias' ? 'noticias' : 'vuelos'
    const archivo = form.get('imagen')
    if (!(archivo instanceof File)) return Response.json({ success: false, message: 'Selecciona una imagen.' }, { status: 400 })
    const extension = MIME_EXTENSION[archivo.type]
    if (!extension || archivo.size < 1 || archivo.size > MAX_BYTES) {
      return Response.json({ success: false, message: 'Usa una imagen JPG, PNG o WEBP de máximo 5 MB.' }, { status: 400 })
    }
    const bytes = new Uint8Array(await archivo.arrayBuffer())
    if (!validarFirma(bytes, archivo.type)) return Response.json({ success: false, message: 'El archivo no coincide con el formato de imagen declarado.' }, { status: 400 })
    const nombre = `${randomUUID()}.${extension}`
    const directorio = path.join(process.cwd(), 'data', 'uploads', categoria)
    await mkdir(directorio, { recursive: true })
    await writeFile(path.join(directorio, nombre), bytes, { flag: 'wx' })
    return Response.json({ success: true, path: `/api/uploads/${categoria}/${nombre}` })
  } catch (error) {
    console.error('Error guardando imagen de vuelo', error)
    return Response.json({ success: false, message: 'No fue posible guardar la imagen.' }, { status: 500 })
  }
}
