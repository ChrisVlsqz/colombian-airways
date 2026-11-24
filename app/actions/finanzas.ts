'use server'

import { createHmac } from 'node:crypto'
import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { registrarActividad } from '@/lib/actividad'
import { db } from '@/lib/db'
import { cuentaFinanciera, movimientoFinanciero, tarjeta } from '@/lib/db/schema'
import { obtenerUsuarioActual } from '@/lib/session'
import { recargarSaldoConTarjeta } from '@/lib/finanzas/pagos'
import { detectarFranquicia } from '@/lib/finanzas/franquicias'

const schemaTarjeta = z.object({
  idTarjeta: z.coerce.number().int().positive().optional(),
  tipo: z.enum(['CREDITO', 'DEBITO']),
  titular: z.string().trim().min(2).max(120),
  numeroTarjeta: z.string().trim().optional(),
  vencimiento: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Indica un vencimiento válido.'),
}).superRefine(({ vencimiento }, context) => {
  const [year, month] = vencimiento.split('-').map(Number)
  const now = new Date()
  if (year < now.getFullYear() || year > 2100) {
    context.addIssue({ code: 'custom', path: ['vencimiento'], message: 'El año de vencimiento debe ser un año válido de 4 dígitos entre el año actual y 2100.' })
  } else if (year === now.getFullYear() && month < now.getMonth() + 1) {
    context.addIssue({ code: 'custom', path: ['vencimiento'], message: 'La tarjeta ya está vencida.' })
  }
})
const schemaRecarga = z.object({ tarjetaId: z.coerce.number().int().positive(), valor: z.coerce.number().finite().int().positive().max(100_000_000) })
const idSchema = z.coerce.number().int().positive()

async function clienteActual() {
  const usuario = await obtenerUsuarioActual()
  if (!usuario || usuario.rol !== 'cliente') throw new Error('Debes iniciar sesión como cliente para gestionar tus finanzas.')
  return usuario
}

function validarLuhn(value: string) {
  if (!/^\d{13,19}$/.test(value)) return false
  let sum = 0
  let double = false
  for (let i = value.length - 1; i >= 0; i--) {
    let digit = Number(value[i])
    if (double) { digit *= 2; if (digit > 9) digit -= 9 }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

function tokenizar(numero: string) {
  const secret = process.env.CARD_TOKEN_SECRET || process.env.BETTER_AUTH_SECRET
  if (!secret || secret.length < 32) throw new Error('El servidor no tiene configurada de forma segura la tokenización de tarjetas.')
  return createHmac('sha256', secret).update(numero).digest('hex')
}

function validarVencimiento(value: string) {
  const [year, month] = value.split('-').map(Number)
  return { year, month }
}

export async function listarTarjetasCliente() {
  const usuario = await clienteActual()
  return db.select({ id: tarjeta.idTarjeta, tipo: tarjeta.tipo, titular: tarjeta.titular, ultimosCuatro: tarjeta.ultimosCuatro, franquicia: tarjeta.franquicia, mes: tarjeta.mesVencimiento, anio: tarjeta.anioVencimiento })
    .from(tarjeta).where(eq(tarjeta.userId, usuario.id)).orderBy(desc(tarjeta.createdAt))
}

export async function guardarTarjeta(formData: FormData): Promise<{ success: boolean; message: string }> {
  try {
    const usuario = await clienteActual()
    const parsed = schemaTarjeta.safeParse(Object.fromEntries(formData.entries()))
    if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los datos de la tarjeta.' }
    const d = parsed.data
    const { month, year } = validarVencimiento(d.vencimiento)
    if (d.idTarjeta) {
      const [updated] = await db.update(tarjeta).set({ tipo: d.tipo, titular: d.titular, mesVencimiento: month, anioVencimiento: year, updatedAt: new Date() })
        .where(and(eq(tarjeta.idTarjeta, d.idTarjeta), eq(tarjeta.userId, usuario.id))).returning({ id: tarjeta.idTarjeta })
      if (!updated) return { success: false, message: 'No encontramos esa tarjeta en tu cuenta.' }
      try { await registrarActividad(usuario.id, 'TARJETA_EDITADA', `•••• ${d.idTarjeta}`) }
      catch (error) { console.error('No se pudo registrar la edición de tarjeta', error) }
    } else {
      const numero = (d.numeroTarjeta ?? '').replace(/[\s-]/g, '')
      if (!validarLuhn(numero)) return { success: false, message: 'El número de tarjeta no tiene un formato válido.' }
      const tokenCifrado = tokenizar(numero)
      try {
        await db.insert(tarjeta).values({ userId: usuario.id, tipo: d.tipo, titular: d.titular, ultimosCuatro: numero.slice(-4), franquicia: detectarFranquicia(numero), tokenCifrado, mesVencimiento: month, anioVencimiento: year })
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === '23505') return { success: false, message: 'Esta tarjeta ya está registrada.' }
        throw error
      }
      try { await registrarActividad(usuario.id, 'TARJETA_REGISTRADA', `•••• ${numero.slice(-4)}`) }
      catch (error) { console.error('No se pudo registrar la tarjeta en auditoría', error) }
    }
    try { revalidatePath('/gestion-financiera/tarjetas'); revalidatePath('/gestion-financiera/saldo') }
    catch (error) { console.error('No se pudo actualizar la vista de tarjetas', error) }
    return { success: true, message: d.idTarjeta ? 'Tarjeta actualizada.' : 'Tarjeta registrada correctamente.' }
  } catch (error) {
    console.error('Error gestionando tarjeta', error)
    return { success: false, message: 'No fue posible guardar la tarjeta. Verifica los datos e inténtalo de nuevo.' }
  }
}

export async function eliminarTarjeta(idTarjeta: number): Promise<{ success: boolean; message: string }> {
  try {
    const usuario = await clienteActual()
    const id = idSchema.safeParse(idTarjeta)
    if (!id.success) return { success: false, message: 'La tarjeta seleccionada no es válida.' }
    const [removed] = await db.delete(tarjeta).where(and(eq(tarjeta.idTarjeta, id.data), eq(tarjeta.userId, usuario.id))).returning({ id: tarjeta.idTarjeta, ultimosCuatro: tarjeta.ultimosCuatro })
    if (!removed) return { success: false, message: 'No encontramos esa tarjeta en tu cuenta.' }
    await registrarActividad(usuario.id, 'TARJETA_ELIMINADA', `•••• ${removed.ultimosCuatro}`)
    revalidatePath('/gestion-financiera/tarjetas'); revalidatePath('/gestion-financiera/saldo')
    return { success: true, message: 'La tarjeta se eliminó.' }
  } catch (error) {
    console.error('Error eliminando tarjeta', error)
    return { success: false, message: 'No fue posible eliminar la tarjeta.' }
  }
}

export async function recargarSaldo(formData: FormData): Promise<{ success: boolean; message: string }> {
  try {
    const usuario = await clienteActual()
    const parsed = schemaRecarga.safeParse(Object.fromEntries(formData.entries()))
    if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Ingresa un valor válido y elige una tarjeta.' }
    const result = await recargarSaldoConTarjeta(usuario.id, parsed.data.valor, parsed.data.tarjetaId)
    try {
      await registrarActividad(usuario.id, 'SALDO_RECARGADO', `${result.referencia}; COP ${result.valor}`)
    } catch (error) {
      // La recarga ya quedó confirmada en la transacción; un fallo de auditoría no debe anunciar un rechazo falso.
      console.error('No se pudo registrar la actividad de recarga aprobada', error)
    }
    try { revalidatePath('/gestion-financiera/saldo') }
    catch (error) { console.error('No se pudo actualizar la vista del saldo recargado', error) }
    return { success: true, message: `Recarga de saldo exitosa. Saldo actual: COP ${result.saldo.toLocaleString('es-CO')}. Referencia ${result.referencia}.` }
  } catch (error) {
    console.error('Error recargando saldo', error)
    return { success: false, message: error instanceof Error ? error.message : 'La recarga fue rechazada; no se modificó el saldo.' }
  }
}

export async function obtenerSaldoYMovimientos(filtros: { desde?: string; hasta?: string; tipo?: string } = {}) {
  const usuario = await clienteActual()
  await db.insert(cuentaFinanciera).values({ userId: usuario.id }).onConflictDoNothing()
  const [cuenta] = await db.select().from(cuentaFinanciera).where(eq(cuentaFinanciera.userId, usuario.id)).limit(1)
  if (!cuenta) throw new Error('No encontramos la cuenta financiera.')
  const where = [eq(movimientoFinanciero.cuentaId, cuenta.id)]
  if (filtros.desde && /^\d{4}-\d{2}-\d{2}$/.test(filtros.desde)) where.push(gte(movimientoFinanciero.createdAt, new Date(`${filtros.desde}T00:00:00`)))
  if (filtros.hasta && /^\d{4}-\d{2}-\d{2}$/.test(filtros.hasta)) where.push(lte(movimientoFinanciero.createdAt, new Date(`${filtros.hasta}T23:59:59.999`)))
  if (['RECARGA', 'DEBITO', 'REINTEGRO'].includes(filtros.tipo ?? '')) where.push(eq(movimientoFinanciero.tipo, filtros.tipo!))
  const movimientos = await db.select().from(movimientoFinanciero).where(and(...where)).orderBy(desc(movimientoFinanciero.createdAt)).limit(500)
  return { saldo: cuenta.saldo, movimientos }
}
