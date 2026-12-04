import { archivarVuelosRealizados } from '@/lib/archivar-vuelos'

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ success: false, message: 'No autorizado.' }, { status: 401 })
  }
  try {
    const total = await archivarVuelosRealizados()
    return Response.json({ success: true, message: `Estado sincronizado para ${total} vuelo(s).`, total })
  } catch (error) {
    console.error('Error en tarea de archivo de vuelos', error)
    return Response.json({ success: false, message: 'No fue posible archivar los vuelos en este momento.' }, { status: 500 })
  }
}
