import 'server-only'

import { randomUUID } from 'node:crypto'
import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { cuentaFinanciera, movimientoFinanciero, pago, tarjeta } from '@/lib/db/schema'
import { obtenerUsuarioActual } from '@/lib/session'

const importeSchema = z.number().finite().int().positive().max(100_000_000)
export type MedioPago = 'SALDO' | 'TARJETA'
export type DatosPago = { metodo: MedioPago; valor: number; tarjetaId?: number; tarjetaExternaValidada?: boolean; referencia?: string }

function nuevaReferencia(prefijo: string) {
  return `${prefijo}-${randomUUID()}`
}

async function asegurarCuenta(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], userId: string) {
  await tx.insert(cuentaFinanciera).values({ userId }).onConflictDoNothing()
  const [row] = await tx.select().from(cuentaFinanciera).where(eq(cuentaFinanciera.userId, userId)).for('update').limit(1)
  if (!row) throw new Error('No fue posible abrir la cuenta financiera.')
  return row
}

async function autorizarTarjeta(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], userId: string, tarjetaId: number) {
  const [row] = await tx.select().from(tarjeta).where(and(eq(tarjeta.idTarjeta, tarjetaId), eq(tarjeta.userId, userId))).for('update').limit(1)
  if (!row) throw new Error('Selecciona una tarjeta registrada en tu cuenta.')
  const hoy = new Date()
  const anioCompleto = row.anioVencimiento < 100 ? 2000 + row.anioVencimiento : row.anioVencimiento
  if (anioCompleto < hoy.getFullYear() || (anioCompleto === hoy.getFullYear() && row.mesVencimiento < hoy.getMonth() + 1)) {
    throw new Error('La tarjeta seleccionada está vencida.')
  }
  // Regla estable del simulador para probar un rechazo sin contactar una pasarela real.
  if (row.ultimosCuatro === '0000') throw new Error('El banco simulado rechazó la tarjeta. El saldo no fue modificado.')
  return row
}

/** Solo debe invocarse dentro de la transacción de una compra o reserva ya validada. */
export async function procesarPagoEnTransaccion(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  userId: string,
  input: DatosPago,
) {
  const valor = importeSchema.parse(input.valor)
  if (input.metodo !== 'SALDO' && input.metodo !== 'TARJETA') throw new Error('Selecciona un medio de pago válido.')
  if (input.metodo === 'TARJETA' && !input.tarjetaExternaValidada && (!Number.isSafeInteger(input.tarjetaId) || !input.tarjetaId)) throw new Error('Selecciona una tarjeta registrada.')
  const referencia = input.referencia?.trim() || nuevaReferencia('PAGO')
  if (!/^[A-Za-z0-9_-]{3,100}$/.test(referencia)) throw new Error('La referencia del pago no es válida.')

  const cuenta = await asegurarCuenta(tx, userId)
  let tarjetaId: number | null = null
  if (input.metodo === 'TARJETA') {
    if (input.tarjetaExternaValidada) tarjetaId = null
    else {
      const card = await autorizarTarjeta(tx, userId, input.tarjetaId!)
      tarjetaId = card.idTarjeta
    }
  } else {
    if (Number(cuenta.saldo) < valor) throw new Error('Saldo insuficiente. Agrega saldo o elige una tarjeta.')
    const [debited] = await tx.update(cuentaFinanciera).set({ saldo: sql`${cuentaFinanciera.saldo} - ${valor}` })
      .where(and(eq(cuentaFinanciera.id, cuenta.id), gte(cuentaFinanciera.saldo, String(valor))))
      .returning({ id: cuentaFinanciera.id })
    if (!debited) throw new Error('Saldo insuficiente. Agrega saldo o elige una tarjeta.')
  }
  await tx.insert(movimientoFinanciero).values({ cuentaId: cuenta.id, tipo: 'DEBITO', valor: valor.toFixed(2), referencia })
  const [saved] = await tx.insert(pago).values({ userId, tarjetaId, metodo: input.metodo, valor: valor.toFixed(2), referencia, estado: 'APROBADO' }).returning({ id: pago.idPago })
  return { success: true as const, pagoId: saved.id, referencia, valor, metodo: input.metodo }
}

/** Servicio interno para compras; no se expone como Server Action sin origen de pago validado. */
export async function procesarPago(input: DatosPago) {
  const usuario = await obtenerUsuarioActual()
  if (!usuario || usuario.rol !== 'cliente') throw new Error('Solo los clientes pueden realizar pagos.')
  return db.transaction((tx) => procesarPagoEnTransaccion(tx, usuario.id, input))
}

/** Recarga con tarjeta simulada; autorización, abono y movimiento ocurren en una sola transacción. */
export async function recargarSaldoConTarjeta(userId: string, valor: number, tarjetaId: number) {
  const amount = importeSchema.parse(valor)
  const reference = nuevaReferencia('REC')
  return db.transaction(async (tx) => {
    const card = await autorizarTarjeta(tx, userId, tarjetaId)
    const cuenta = await asegurarCuenta(tx, userId)
    const [updated] = await tx.update(cuentaFinanciera).set({ saldo: sql`${cuentaFinanciera.saldo} + ${amount}` })
      .where(eq(cuentaFinanciera.id, cuenta.id)).returning({ saldo: cuentaFinanciera.saldo })
    if (!updated) throw new Error('No fue posible acreditar el saldo.')
    await tx.insert(movimientoFinanciero).values({ cuentaId: cuenta.id, tipo: 'RECARGA', valor: amount.toFixed(2), referencia: reference })
    await tx.insert(pago).values({ userId, tarjetaId: card.idTarjeta, metodo: 'TARJETA', valor: amount.toFixed(2), referencia: reference, estado: 'APROBADO' })
    return { success: true as const, referencia: reference, saldo: Number(updated.saldo), valor: amount }
  })
}
