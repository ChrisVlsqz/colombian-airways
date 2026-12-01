import 'server-only'

import { and, count, eq, gt, inArray, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { reservaCompra, tiquete } from '@/lib/db/schema'

export type OcupacionVuelo = { PRIMERA: number; ECONOMICA: number }

/** Suma tiquetes activos de reservas vigentes y compras pagadas. */
export async function obtenerOcupacionVuelos(vueloIds: number[]): Promise<Map<number, OcupacionVuelo>> {
  const ids = [...new Set(vueloIds)]
  const resultado = new Map(ids.map((id) => [id, { PRIMERA: 0, ECONOMICA: 0 }]))
  if (!ids.length) return resultado

  const ahora = new Date()
  const reservaQueOcupaCupo = or(
    and(eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')),
    and(eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), gt(reservaCompra.venceEn, ahora)),
  )!
  const tiquetes = await db.select({ vueloId: tiquete.vueloId, clase: tiquete.clase, total: count() })
    .from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
    .where(and(inArray(tiquete.vueloId, ids), eq(tiquete.estado, 'ACTIVO'), reservaQueOcupaCupo))
    .groupBy(tiquete.vueloId, tiquete.clase)

  for (const row of tiquetes) {
    if (row.clase !== 'PRIMERA' && row.clase !== 'ECONOMICA') continue
    const ocupacion = resultado.get(row.vueloId)
    if (ocupacion) ocupacion[row.clase] += Number(row.total)
  }

  return resultado
}
