import { obtenerOCrearSesionVisitante } from '@/lib/visitor-session'
import { obtenerUsuarioActual } from '@/lib/session'
import { vincularSesionVisitante } from '@/lib/visitor-session'

export async function POST() {
  try {
    await obtenerOCrearSesionVisitante()
    const usuario = await obtenerUsuarioActual()
    if (usuario) await vincularSesionVisitante(usuario.id)
    return Response.json({ success: true })
  } catch (error) {
    console.error('No se pudo iniciar la sesión anónima', error)
    return Response.json({ success: false }, { status: 500 })
  }
}
