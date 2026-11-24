import { liberarCarritosVencidos } from '@/app/actions/reservas'
import { liberarReservasVencidas } from '@/lib/reservas/planificador'
import { procesarNotificacionesCompra } from '@/lib/reservas/outbox'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ success: false, message: 'No autorizado.' }, { status: 401 })
  }

  try {
    const [, reservas] = await Promise.all([
      liberarCarritosVencidos(),
      liberarReservasVencidas(),
      procesarNotificacionesCompra(),
    ])
    return Response.json({ success: true, reservasExpiradas: reservas.expired })
  } catch (error) {
    console.error('Error en la limpieza de reservas y notificaciones', error)
    return Response.json({ success: false, message: 'No fue posible procesar vencimientos y notificaciones.' }, { status: 500 })
  }
}
