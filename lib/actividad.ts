import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { parametroSistema, registroActividad } from '@/lib/db/schema'

export async function registrarActividad(
  userId: string | null,
  accion: string,
  detalle?: string,
) {
  try {
    await db.insert(registroActividad).values({ userId, accion, detalle })
  } catch (error) {
    console.error('No se pudo registrar la actividad', accion, error)
  }
}

export async function obtenerParametroNumerico(clave: string, porDefecto: number) {
  const [fila] = await db
    .select({ valor: parametroSistema.valor })
    .from(parametroSistema)
    .where(eq(parametroSistema.clave, clave))
    .limit(1)
  const numero = Number(fila?.valor)
  return Number.isFinite(numero) && numero > 0 ? numero : porDefecto
}
