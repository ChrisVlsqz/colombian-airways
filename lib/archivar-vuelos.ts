import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { ciudad, noticia, vuelo } from '@/lib/db/schema'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'
import { registrarActividad } from '@/lib/actividad'

export async function archivarVuelosRealizados(): Promise<number> {
  const rows = await db.select({ flight: vuelo, zona: ciudad.zonaHoraria }).from(vuelo)
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).where(eq(vuelo.estado, 'PROGRAMADO'))
  let archived = 0
  for (const row of rows) {
    try {
      const instant = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zona)
      if (instant > new Date()) continue
      await db.transaction(async (tx) => {
        const [updated] = await tx.update(vuelo).set({ estado: 'REALIZADO', archivadoEn: new Date() })
          .where(and(eq(vuelo.idVuelo, row.flight.idVuelo), eq(vuelo.estado, 'PROGRAMADO'))).returning({ id: vuelo.idVuelo })
        if (!updated) return
        await tx.update(noticia).set({ activa: false }).where(eq(noticia.idVuelo, row.flight.idVuelo))
      })
      await registrarActividad(null, 'VUELO_ARCHIVADO', row.flight.codigoVuelo)
      archived++
    } catch (error) {
      console.error('Se reintentará archivar el vuelo en la siguiente ejecución', row.flight.idVuelo, error)
    }
  }
  return archived
}
