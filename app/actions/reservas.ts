'use server'

import { randomInt, randomUUID } from 'node:crypto'
import { and, asc, eq, gt, inArray, lte, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { carrito, ciudad, itemCarrito, notificacionCorreo, pasajero, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { obtenerUsuarioActual } from '@/lib/session'
import { procesarPagoEnTransaccion, type MedioPago } from '@/lib/finanzas/pagos'
import { limpiarEstadoVisitante } from '@/lib/visitor-session'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'
import { reservaVencida } from '@/lib/reservas/reglas'
import { asignarSillas, liberarCuposPromocion, operacionSchema, obtenerVuelosBloqueados, registrarPasajeros, reducirCuposPromocion, validarConteosYDuplicados, validarTrayecto, validarYObtenerTarifa } from '@/lib/reservas/operaciones'

const idSchema = z.coerce.number().int().positive()
const pagoSchema = z.object({ metodo: z.enum(['SALDO', 'TARJETA']), tarjetaId: z.preprocess((v) => v === '' || v == null ? undefined : v, z.coerce.number().int().positive().optional()) }).superRefine((v, ctx) => { if (v.metodo === 'TARJETA' && !v.tarjetaId) ctx.addIssue({ code: 'custom', path: ['tarjetaId'], message: 'Selecciona una tarjeta registrada.' }) })

async function cliente() {
  const user = await obtenerUsuarioActual()
  if (!user || user.rol !== 'cliente') throw new Error('Solo los clientes pueden reservar o comprar tiquetes.')
  return user
}
function codigo(prefix: 'RSV' | 'CMP') { return `SGTA-${prefix}-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}` }
function notificar(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], email: string, asunto: string, cuerpo: string) {
  return tx.insert(notificacionCorreo).values({ destinatario: email, asunto, cuerpo, estado: 'PENDIENTE', intentos: 0 })
}
async function encolarCodigosReserva(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], reservaId: number, codigoReserva: string) {
  const origin = alias(ciudad, 'codigo_reserva_origen')
  const destination = alias(ciudad, 'codigo_reserva_destino')
  const tickets = await tx.select({ passengerId: pasajero.idPasajero, email: pasajero.correo, name: pasajero.nombres, surname: pasajero.apellidos, flight: vuelo.codigoVuelo, origin: origin.nombre, destination: destination.nombre, date: vuelo.fechaSalida, time: vuelo.horaSalida, seat: tiquete.numeroSilla, className: tiquete.clase, tramo: tiquete.tramo })
    .from(tiquete).innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(eq(tiquete.reservaCompraId, reservaId)).orderBy(asc(tiquete.idTiquete))
  const byPassenger = new Map<number, { email: string; name: string; details: string[] }>()
  for (const ticket of tickets) {
    const person = byPassenger.get(ticket.passengerId) ?? { email: ticket.email, name: `${ticket.name} ${ticket.surname}`, details: [] }
    person.details.push(`${ticket.tramo === 'REGRESO' ? 'Regreso' : 'Ida'}: vuelo ${ticket.flight}, ${ticket.origin} → ${ticket.destination}, salida ${ticket.date} ${ticket.time.slice(0, 5)}, silla ${ticket.seat}, clase ${ticket.className}`)
    byPassenger.set(ticket.passengerId, person)
  }
  for (const passenger of byPassenger.values()) {
    await notificar(tx, passenger.email, 'Tu Código de Reserva SGTA', `Hola ${passenger.name}. Tu código de reserva es ${codigoReserva}. Detalle de tiquetes: ${passenger.details.join('; ')}.`)
  }
}
function legs(data: z.infer<typeof operacionSchema>) { return data.tipoTrayecto === 'COMPLETO' ? [{ id: data.vueloId, tramo: 'IDA' as const }, { id: data.regresoId!, tramo: 'REGRESO' as const }] : [{ id: data.vueloId, tramo: 'IDA' as const }] }
function promoIdFromCart(step: string) { const match = /^PROMO:(\d+)$/.exec(step); return match ? Number(match[1]) : undefined }
async function limpiarEstadoVisitanteSeguro() {
  try {
    await limpiarEstadoVisitante()
  } catch (error) {
    // The reservation or purchase is already committed; cleanup must not turn it into a false failure.
    console.error('No se pudo limpiar la intención de compra ya procesada', error)
  }
}

export async function crearReserva(form: FormData): Promise<{ success: boolean; message: string }> {
  try {
    const user = await cliente()
    const parsed = operacionSchema.safeParse({ ...Object.fromEntries(form.entries()), viajeros: JSON.parse(String(form.get('viajeros') ?? '[]')) })
    if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los datos de los viajeros.' }
    const d = parsed.data
    const result = await db.transaction(async (tx) => {
      const flightRows = await obtenerVuelosBloqueados(tx, legs(d).map((l) => l.id))
      validarTrayecto(d, flightRows)
      const ids = await registrarPasajeros(tx, user.id, d.viajeros)
      await validarConteosYDuplicados(tx, user.id, flightRows, d.clase, ids, null)
      const start = flightRows.find((f) => f.vuelo.idVuelo === d.vueloId)!
      const departure = convertirHoraLocalAInstante(`${start.vuelo.fechaSalida}T${start.vuelo.horaSalida.slice(0, 5)}`, start.zonaOrigen)
      const venceEn = new Date(Math.min(Date.now() + 24 * 60 * 60 * 1000, departure.getTime() - 60 * 60 * 1000))
      if (venceEn <= new Date()) throw new Error('El vuelo sale en menos de una hora y ya no admite reservas.')
      const fareRows = await Promise.all(legs(d).map(async (leg) => { const flight=flightRows.find((f)=>f.vuelo.idVuelo===leg.id)!; return {leg,flight,fare:await validarYObtenerTarifa(tx,flight,d.clase,leg.id===d.vueloId?d.promoId:undefined)} }))
      const valorTotal = fareRows.reduce((sum, row) => sum + row.fare.valor * ids.length, 0)
      const [reservation] = await tx.insert(reservaCompra).values({ codigoReserva: codigo('RSV'), clienteId: user.id, tipo: 'RESERVA', tipoTrayecto: d.tipoTrayecto, estado: 'VIGENTE', venceEn, valorTotal: valorTotal.toFixed(2) }).returning({ id: reservaCompra.idReservaCompra, codigo: reservaCompra.codigoReserva })
      for (const row of fareRows) {
        const seats = await asignarSillas(tx, row.flight, d.clase, ids)
        await tx.insert(tiquete).values(ids.map((pasajeroId, i) => ({ reservaCompraId: reservation.id, pasajeroId, vueloId: row.flight.vuelo.idVuelo, tramo: row.leg.tramo, clase: d.clase, numeroSilla: seats[i], estado: 'ACTIVO', valorPagado: row.fare.valor.toFixed(2), promocionId: row.fare.promocionId })))
        if (row.fare.promocionId) await reducirCuposPromocion(tx, row.fare.promocionId, ids.length)
      }
      await tx.update(carrito).set({ estado: 'ABANDONADO', retencionHasta: null, updatedAt: new Date() })
        .where(and(eq(carrito.userId, user.id), eq(carrito.estado, 'EN_CURSO')))
      return reservation
    })
    await limpiarEstadoVisitanteSeguro()
    revalidatePath('/carrito'); revalidatePath('/mis-compras-y-reservas')
    return { success: true, message: `Reserva ${result.codigo} creada. Vence en 24 horas o una hora antes de la salida.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible crear la reserva.' } }
}

export async function agregarAlCarrito(form: FormData): Promise<{ success: boolean; message: string }> {
  try {
    const user = await cliente()
    const parsed = operacionSchema.safeParse({ ...Object.fromEntries(form.entries()), viajeros: JSON.parse(String(form.get('viajeros') ?? '[]')) })
    if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los datos de los viajeros.' }
    const d = parsed.data
    await db.transaction(async (tx) => {
      const flightRows = await obtenerVuelosBloqueados(tx, legs(d).map((l) => l.id)); validarTrayecto(d, flightRows)
      const ids = await registrarPasajeros(tx, user.id, d.viajeros)
      await validarConteosYDuplicados(tx, user.id, flightRows, d.clase, ids, null)
      for (const leg of legs(d)) await validarYObtenerTarifa(tx, flightRows.find((f) => f.vuelo.idVuelo === leg.id)!, d.clase, d.promoId)
      const now = new Date()
      const [existing] = await tx.select().from(carrito).where(and(eq(carrito.userId, user.id), eq(carrito.estado, 'EN_CURSO'))).orderBy(asc(carrito.idCarrito)).for('update').limit(1)
      if (existing) {
        await tx.update(carrito).set({ estado: 'ABANDONADO', retencionHasta: null, updatedAt: now }).where(eq(carrito.idCarrito, existing.idCarrito))
        await tx.delete(itemCarrito).where(eq(itemCarrito.carritoId, existing.idCarrito))
      }
      const expires = new Date(now.getTime() + 15 * 60_000)
      const [cart] = await tx.insert(carrito).values({ userId: user.id, accion: 'COMPRAR', tipoTrayecto: d.tipoTrayecto, estado: 'EN_CURSO', pasoActual: d.promoId ? `PROMO:${d.promoId}` : 'PAGO', retencionHasta: expires, venceEn: expires }).returning({ id: carrito.idCarrito })
      for (const leg of legs(d)) await tx.insert(itemCarrito).values(ids.map((pasajeroId) => ({ carritoId: cart.id, vueloId: leg.id, tramo: leg.tramo, clase: d.clase, pasajeroId })))
    })
    revalidatePath('/carrito')
    return { success: true, message: 'Los cupos quedaron retenidos por 15 minutos. Continúa el pago desde el carrito.' }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible agregar al carrito.' } }
}

export async function finalizarCompra(form: FormData): Promise<{ success: boolean; message: string; codigo?: string }> {
  try {
    const user = await cliente()
    if (form.get('terminos') !== 'on') return { success: false, message: 'Debes aceptar los términos y condiciones.' }
    const payment = pagoSchema.safeParse(Object.fromEntries(form.entries()))
    if (!payment.success) return { success: false, message: payment.error.issues[0]?.message ?? 'Selecciona el medio de pago.' }
    const [cartRow] = await db.select().from(carrito).where(and(eq(carrito.userId, user.id), eq(carrito.estado, 'EN_CURSO'))).orderBy(asc(carrito.createdAt)).limit(1)
    if (!cartRow) return { success: false, message: 'No tienes un carrito activo.' }
    const done = await db.transaction(async (tx) => {
      const [cart] = await tx.select().from(carrito).where(and(eq(carrito.idCarrito, cartRow.idCarrito), eq(carrito.userId, user.id), eq(carrito.estado, 'EN_CURSO'))).for('update').limit(1)
      if (!cart || !cart.retencionHasta || cart.retencionHasta <= new Date()) throw new Error('La retención venció. Vuelve a seleccionar tus tiquetes.')
      const items = await tx.select().from(itemCarrito).where(eq(itemCarrito.carritoId, cart.idCarrito)).orderBy(asc(itemCarrito.idItem))
      if (!items.length || items.some((i) => !i.pasajeroId)) throw new Error('El carrito no tiene viajeros completos.')
      const flightRows = await obtenerVuelosBloqueados(tx, [...new Set(items.map((i) => i.vueloId))])
      const passengerIds = [...new Set(items.map((i) => i.pasajeroId!))]
      const first = items.find((i) => i.tramo === 'IDA')!
      const returnItem = items.find((i) => i.tramo === 'REGRESO')
      const passengerRows = await tx.select().from(pasajero).where(inArray(pasajero.idPasajero, passengerIds))
      const data = { vueloId: first.vueloId, regresoId: returnItem?.vueloId, tipoTrayecto: returnItem ? 'COMPLETO' as const : 'UNICO' as const, clase: first.clase as 'PRIMERA'|'ECONOMICA', viajeros: passengerRows.map((p) => ({ documento:p.documento,nombres:p.nombres,apellidos:p.apellidos,fechaNacimiento:p.fechaNacimiento,genero:p.genero as 'FEMENINO'|'MASCULINO'|'OTRO',telefono:p.telefono,correo:p.correo,nombreContacto:p.nombreContacto,telefonoContacto:p.telefonoContacto })) }
      const valid = operacionSchema.safeParse(data); if (!valid.success) throw new Error('Los datos del carrito ya no son válidos.')
      validarTrayecto(valid.data, flightRows)
      await validarConteosYDuplicados(tx, user.id, flightRows, first.clase as 'PRIMERA'|'ECONOMICA', passengerIds, cart.idCarrito)
      const promoId = promoIdFromCart(cart.pasoActual)
      const fares = await Promise.all(flightRows.map(async (f) => ({ f, fare: await validarYObtenerTarifa(tx, f, first.clase as 'PRIMERA'|'ECONOMICA', f.vuelo.idVuelo===items.find((i)=>i.tramo==='IDA')?.vueloId?promoId:undefined) })))
      const total = fares.reduce((n, x) => n + x.fare.valor * passengerIds.length, 0)
      const reservationCode = codigo('CMP')
      const paymentResult = await procesarPagoEnTransaccion(tx, user.id, { metodo: payment.data.metodo as MedioPago, tarjetaId: payment.data.tarjetaId, valor: total, referencia: reservationCode })
      const [purchase] = await tx.insert(reservaCompra).values({ codigoReserva: reservationCode, clienteId: user.id, carritoId: cart.idCarrito, tipo: 'COMPRA', tipoTrayecto: cart.tipoTrayecto, estado: 'PAGADA', valorTotal: total.toFixed(2) }).returning({ id: reservaCompra.idReservaCompra })
      for (const { f, fare } of fares) {
        const group = items.filter((i) => i.vueloId === f.vuelo.idVuelo)
        const pax = group.map((i) => i.pasajeroId!)
        const seats = await asignarSillas(tx, f, first.clase as 'PRIMERA'|'ECONOMICA', pax)
        await tx.insert(tiquete).values(group.map((item, i) => ({ reservaCompraId: purchase.id, pasajeroId: pax[i], vueloId: f.vuelo.idVuelo, tramo: item.tramo, clase: item.clase, numeroSilla: seats[i], estado: 'ACTIVO', valorPagado: fare.valor.toFixed(2), promocionId: fare.promocionId })))
        if (fare.promocionId) await reducirCuposPromocion(tx, fare.promocionId, pax.length)
      }
      await tx.update(carrito).set({ estado: 'CONFIRMADO', retencionHasta: null, pasoActual: 'COMPLETADO', updatedAt: new Date() }).where(eq(carrito.idCarrito, cart.idCarrito))
      await encolarCodigosReserva(tx, purchase.id, reservationCode)
      return { code: reservationCode, paymentResult }
    })
    await limpiarEstadoVisitanteSeguro()
    revalidatePath('/carrito'); revalidatePath('/mis-compras-y-reservas')
    return { success: true, codigo: done.code, message: `Compra ${done.code} confirmada. Referencia de pago: ${done.paymentResult.referencia}.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible completar la compra.' } }
}

export async function cancelarReserva(idReserva: number): Promise<{ success: boolean; message: string }> {
  try {
    const user = await cliente(); const id = idSchema.safeParse(idReserva); if (!id.success) return { success:false,message:'La reserva no es válida.' }
    await db.transaction(async (tx) => {
      const [r] = await tx.select().from(reservaCompra).where(and(eq(reservaCompra.idReservaCompra,id.data),eq(reservaCompra.clienteId,user.id))).for('update').limit(1)
      if (!r || r.tipo !== 'RESERVA' || r.estado !== 'VIGENTE') throw new Error('Solo puedes cancelar una reserva vigente de tu cuenta.')
      if (reservaVencida(r.venceEn)) throw new Error('La reserva ya venció y no se puede cancelar. Los cupos se liberarán automáticamente.')
      await tx.update(reservaCompra).set({ estado:'CANCELADA' }).where(eq(reservaCompra.idReservaCompra,r.idReservaCompra))
      await tx.update(tiquete).set({ estado:'CANCELADO' }).where(and(eq(tiquete.reservaCompraId,r.idReservaCompra),eq(tiquete.estado,'ACTIVO')))
      await liberarCuposPromocion(tx,r.idReservaCompra)
    })
    revalidatePath('/mis-compras-y-reservas'); return {success:true,message:'Reserva cancelada y cupos liberados.'}
  } catch(error) { return {success:false,message:error instanceof Error?error.message:'No fue posible cancelar la reserva.'} }
}

export async function convertirReservaEnCompra(form: FormData): Promise<{ success:boolean; message:string }> {
  try {
    const user=await cliente(); const id=idSchema.safeParse(form.get('reservaId')); if(!id.success)return {success:false,message:'La reserva no es válida.'}
    if (form.get('terminos') !== 'on') return { success: false, message: 'Debes aceptar los términos y condiciones antes de pagar la reserva.' }
    const payment=pagoSchema.safeParse(Object.fromEntries(form.entries())); if(!payment.success)return {success:false,message:payment.error.issues[0]?.message??'Selecciona el medio de pago.'}
    const result=await db.transaction(async(tx)=>{
      const [r]=await tx.select().from(reservaCompra).where(and(eq(reservaCompra.idReservaCompra,id.data),eq(reservaCompra.clienteId,user.id))).for('update').limit(1)
      if(!r||r.tipo!=='RESERVA'||r.estado!=='VIGENTE'||reservaVencida(r.venceEn))throw new Error('La reserva ya no está vigente.')
      const pay=await procesarPagoEnTransaccion(tx,user.id,{metodo:payment.data.metodo,tarjetaId:payment.data.tarjetaId,valor:Number(r.valorTotal),referencia:r.codigoReserva})
      await tx.update(reservaCompra).set({tipo:'COMPRA',estado:'PAGADA',venceEn:null,convertidaEn:new Date()}).where(eq(reservaCompra.idReservaCompra,r.idReservaCompra))
      await encolarCodigosReserva(tx,r.idReservaCompra,r.codigoReserva)
      return pay
    })
    await limpiarEstadoVisitanteSeguro()
    revalidatePath('/mis-compras-y-reservas');return {success:true,message:`Reserva pagada correctamente. Referencia ${result.referencia}.`}
  }catch(error){return {success:false,message:error instanceof Error?error.message:'No fue posible pagar la reserva.'}}
}

export async function liberarCarritosVencidos() {
  const now=new Date()
  const rows=await db.select({id:carrito.idCarrito}).from(carrito).where(and(eq(carrito.estado,'EN_CURSO'),lte(carrito.retencionHasta,now))).limit(100)
  for(const row of rows) await db.update(carrito).set({estado:'EXPIRADO',retencionHasta:null,updatedAt:now}).where(and(eq(carrito.idCarrito,row.id),eq(carrito.estado,'EN_CURSO')))
}
