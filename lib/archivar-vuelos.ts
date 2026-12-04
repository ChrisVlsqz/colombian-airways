import { and, eq, inArray, lte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { ciudad, noticia, vuelo } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'

export async function archivarVuelosRealizados(): Promise<number> {
  // fecha_salida y hora_salida son hora local del origen; filtra vencidos en PostgreSQL.
  const salidaInstante = sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`
  const vencidos = await db.select({ id: vuelo.idVuelo, codigo: vuelo.codigoVuelo }).from(vuelo)
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .where(and(eq(vuelo.estado, 'PROGRAMADO'), lte(salidaInstante, sql`now()`)))

  if (!vencidos.length) return 0
  const ids = vencidos.map(({ id }) => id)
  const actualizados = await db.transaction(async (tx) => {
    const rows = await tx.update(vuelo).set({ estado: 'REALIZADO', archivadoEn: new Date() })
      .where(and(eq(vuelo.estado, 'PROGRAMADO'), inArray(vuelo.idVuelo, ids)))
      .returning({ id: vuelo.idVuelo, codigo: vuelo.codigoVuelo })
    if (rows.length) {
      await tx.update(noticia).set({ activa: false }).where(inArray(noticia.idVuelo, rows.map(({ id }) => id)))
    }
    return rows
  })

  await Promise.all(actualizados.map(({ codigo }) => registrarActividad(null, 'VUELO_ARCHIVADO', codigo)))
  return actualizados.length
}
