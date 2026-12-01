'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { suscripcionNoticias } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { obtenerUsuarioActual } from '@/lib/session'

/** HU-33: suscribirse o cancelar la suscripción al feed de noticias. */
export async function cambiarSuscripcion(activar: boolean) {
  const sesion = await obtenerUsuarioActual()
  if (!sesion || sesion.rol !== 'cliente') {
    return { ok: false, mensaje: 'Inicia sesión como cliente para gestionar tu suscripción.' }
  }

  const ahora = new Date()
  try {
    await db
      .insert(suscripcionNoticias)
      .values({ userId: sesion.id, activa: activar, suscritoEn: ahora })
      .onConflictDoUpdate({
        target: suscripcionNoticias.userId,
        set: activar
          ? { activa: true, suscritoEn: ahora, canceladoEn: null }
          : { activa: false, canceladoEn: ahora },
      })
  } catch (error) {
    console.error('Error actualizando suscripción a noticias', error)
    return { ok: false, mensaje: 'No se pudo actualizar tu suscripción. Intenta nuevamente.' }
  }

  await registrarActividad(sesion.id, activar ? 'SUSCRIPCION_NOTICIAS' : 'CANCELAR_SUSCRIPCION')
  revalidatePath('/noticias')
  revalidatePath('/noticias/promociones')
  revalidatePath('/configuracion/preferencias')
  return {
    ok: true,
    mensaje: activar
      ? 'Te suscribiste al feed de noticias.'
      : 'Cancelaste tu suscripción al feed de noticias.',
  }
}
