'use server'

import { createHmac, randomInt, randomUUID } from 'node:crypto'
import { and, asc, desc, eq, gt, gte, inArray, lte, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { db } from '@/lib/db'
import { busquedaRegistrada, ciudad, cuentaFinanciera, intentoLogin, movimientoFinanciero, noticia, notificacionCorreo, pasajero, perfil, promocion, reservaCompra, rutaAerea, tarjeta, tiquete, verification, vuelo } from '@/lib/db/schema'
import { obtenerUsuarioActual } from '@/lib/session'
import { procesarPagoEnTransaccion } from '@/lib/finanzas/pagos'
import { crearOtp, eliminarOtp, enviarOtp, nuevoRetoOtp, verificarOtp } from '@/lib/otp'
import { EntregaCorreoIncierta } from '@/lib/smtp'
import type { ConfirmacionCompraCorreo } from '@/lib/notificaciones'
import { procesarNotificacionInmediata } from '@/lib/reservas/outbox'
import { limpiarEstadoVisitante, guardarReservaPendiente } from '@/lib/visitor-session'
import { convertirHoraLocalAInstante, cumpleAnticipacionMinima, fechaHoyEnBogota } from '@/lib/vuelos'
import { reservaVencida } from '@/lib/reservas/reglas'
import { obtenerParametroNumerico, registrarActividad } from '@/lib/actividad'
import { obtenerOcupacionVuelos } from '@/lib/reservas/disponibilidad'
import { liberarReservasVencidas } from '@/lib/reservas/planificador'
import { calcularPrecioPromocional } from '@/lib/promociones'
import { asignarSillas, crearReservaPersistida, liberarCuposPromocion, operacionSchema, obtenerVuelosBloqueados, registrarPasajeros, reducirCuposPromocion, validarConteosYDuplicados, validarTrayecto, validarYObtenerTarifa } from '@/lib/reservas/operaciones'

const idSchema = z.coerce.number().int().positive()
const PASARELA_RESERVA_COOKIE = 'sgta_pasarela_reserva'
const MARCADOR_COMPRA_CONFIRMADA = 'SGTA_COMPRA_CONFIRMADA_V1\n'
export type OpcionReubicacion = { id: number; codigo: string; fecha: string; hora: string; origen: string; destino: string; disponibles: number; tarifa: number; clase: string }
export type MapaSillas = { ticketId: number; current: number; confirmed: boolean; changes: number; checkedIn: boolean; flight: string; className: string; seats: { number: number; status: 'ASIGNADA' | 'OCUPADA' | 'LIBRE' }[] }
export type AccionTiquete = { id: number; code: string; seat: number; className: string; flightState: string; checkedIn: boolean; changes: number; checkinEligible: boolean; canCancel: boolean; cancellationReason?: string; needsResolution: boolean; refundAmount: number; map: MapaSillas | null; alternatives: OpcionReubicacion[] }
export type ResultadoTiqueteCheckin = { id: number; code: string; flight: string; origin: string; destination: string; departure: string; seat: number; className: string; traveler: string; checkedIn: boolean; boardingToken?: string; eligible: boolean }
export type ResultadoCheckin = { success: boolean; message: string; pasabordos?: { id: number; url: string; token: string }[] }
export type ResultadoTiqueteCheckinVisitante = { id: number; flight: string; origin: string; destination: string; departure: string; seat: number; className: string; eligible: boolean; message?: string }
type CheckinVisitanteRow = {
  ticket: typeof tiquete.$inferSelect
  purchase: typeof reservaCompra.$inferSelect
  flight: typeof vuelo.$inferSelect
  passenger: typeof pasajero.$inferSelect
  origin: string
  zone: string
  destination: string
}
type ResultadoBusquedaCheckinVisitante = { success: true; tiquetes: ResultadoTiqueteCheckinVisitante[] } | { success: false; message: string }
type ResultadoSolicitudOtpCheckinVisitante = { success: true; challenge: string; correoEnmascarado: string; message: string } | { success: false; message: string; requiereLogin?: boolean }
type ResultadoConfirmacionCheckinVisitante = { success: true; message: string; pasabordo: { id: number; token: string; url: string } } | { success: false; message: string }

type TransaccionReservas = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function vueloConZona(vueloId: number, query: any = db) {
  const destino = alias(ciudad, `destino_ticket_${vueloId}`)
  const [row] = await query.select({ vuelo, zonaOrigen: ciudad.zonaHoraria, origen: ciudad.nombre, destino: destino.nombre })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(eq(vuelo.idVuelo, vueloId)).limit(1)
  return row
}

function horarioVuelo(row: { vuelo: typeof vuelo.$inferSelect; zonaOrigen: string }) {
  return convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zonaOrigen)
}

async function validarVentanaCheckin(row: { vuelo: typeof vuelo.$inferSelect; zonaOrigen: string }, ahora = new Date()) {
  const [apertura, cierre] = await Promise.all([
    obtenerParametroNumerico('CHECKIN_APERTURA_HORAS', 24),
    obtenerParametroNumerico('CHECKIN_CIERRE_MINUTOS', 60),
  ])
  const salida = horarioVuelo(row)
  const abre = new Date(salida.getTime() - apertura * 60 * 60_000)
  const cierra = new Date(salida.getTime() - cierre * 60_000)
  if (ahora < abre) throw new Error(`El check-in abre ${abre.toLocaleString('es-CO', { timeZone: row.zonaOrigen })} (${row.zonaOrigen}).`)
  if (ahora >= cierra) throw new Error('El check-in ya cerró para este vuelo.')
}

function normalizarDocumentoCheckin(value: string) {
  return value.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase()
}

function enmascararCorreo(email: string) {
  const [local = '', domain = ''] = email.split('@')
  const [host = '', ...suffix] = domain.split('.')
  const localMasked = local.length <= 2 ? `${local[0] ?? '*'}${'*'.repeat(Math.max(1, local.length - 1))}` : `${'*'.repeat(Math.max(3, local.length - 2))}${local.slice(-2)}`
  const domainMasked = `${host[0] ?? '*'}***${suffix.length ? `.${suffix.join('.')}` : ''}`
  return `${localMasked}@${domainMasked}`
}

async function consultarTiquetesCheckinVisitante(codigoReserva: string, documento: string, query: any = db): Promise<CheckinVisitanteRow[]> {
  const destination = alias(ciudad, 'checkin_visitante_destino')
  const normalizedDocument = sql`upper(regexp_replace(${pasajero.documento}, '[^A-Za-z0-9]', '', 'g'))`
  return query.select({
    ticket: tiquete, purchase: reservaCompra, flight: vuelo, passenger: pasajero,
    origin: ciudad.nombre, zone: ciudad.zonaHoraria, destination: destination.nombre,
  }).from(tiquete)
    .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
    .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
    .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(
      eq(reservaCompra.codigoReserva, codigoReserva), eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA'),
      eq(tiquete.estado, 'ACTIVO'), eq(normalizedDocument, documento),
    )).orderBy(asc(tiquete.idTiquete)).limit(20)
}

function linkPasabordo(ticketId: number, token: string) { return `/api/pasabordos/${ticketId}?token=${encodeURIComponent(token)}` }

async function encolarPasabordo(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], datos: { id: number; documento: string; email: string; pasajero: string; codigoReserva: string; codigoVuelo: string; origen: string; destino: string; salida: string; clase: string; silla: number }) {
  const token = createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? 'sgta-pasabordo').update(`${datos.id}:${datos.documento}`).digest('hex')
  const body = [
    `Hola ${datos.pasajero}. Tu check-in está confirmado.`,
    `Vuelo ${datos.codigoVuelo}: ${datos.origen} → ${datos.destino}. Salida: ${datos.salida}.`,
    `Clase ${datos.clase}; silla ${datos.silla}; reserva ${datos.codigoReserva}.`,
    `Descarga tu pasabordo: ${process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'}${linkPasabordo(datos.id, token)}`,
  ].join('\n')
  await tx.update(tiquete).set({ pdfPasabordo: token }).where(eq(tiquete.idTiquete, datos.id))
  await tx.insert(notificacionCorreo).values({ destinatario: datos.email, asunto: `Pasabordo ${datos.codigoVuelo} · ${datos.codigoReserva}`, cuerpo: body, estado: 'PENDIENTE', intentos: 0 })
}
const pagoSchema = z.object({ metodo: z.enum(['SALDO', 'TARJETA']), tarjetaId: z.preprocess((v) => v === '' || v == null ? undefined : v, z.coerce.number().int().positive().optional()), cuotas: z.preprocess((v) => v === '' || v == null ? 1 : v, z.coerce.number().int().min(1).max(36)) }).superRefine((v, ctx) => { if (v.metodo === 'TARJETA' && !v.tarjetaId) ctx.addIssue({ code: 'custom', path: ['tarjetaId'], message: 'Selecciona una tarjeta registrada.' }) })
const tarjetaNuevaSchema = z.object({ titular: z.string().trim().min(2).max(120), numeroTarjeta: z.string().regex(/^\d{13,19}$/), vencimiento: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), cvv: z.string().regex(/^\d{3,4}$/), cuotas: z.coerce.number().int().min(1).max(36).default(1), tipoTarjeta: z.enum(['CREDITO','DEBITO']) })
function luhn(numero: string) { let sum=0,double=false; for(let i=numero.length-1;i>=0;i--){let n=Number(numero[i]);if(double){n*=2;if(n>9)n-=9}sum+=n;double=!double}return /^\d{13,19}$/.test(numero)&&sum%10===0 }
function validarCvvGuardado(form: FormData, metodo: string) { return metodo !== 'TARJETA' || /^\d{3,4}$/.test(String(form.get('cvv') ?? '')) }

async function cliente() {
  const user = await obtenerUsuarioActual()
  if (!user || user.rol !== 'cliente') throw new Error('Solo los clientes pueden reservar o comprar tiquetes.')
  return user
}

async function clienteParaCheckin() {
  const user = await obtenerUsuarioActual()
  if (!user) redirect('/iniciar-sesion?checkin=1')
  if (user.rol !== 'cliente') redirect('/acceso-denegado')
  return user
}
function codigo(prefix: 'RSV' | 'CMP') { return `SGTA-${prefix}-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}` }
function notificar(tx: TransaccionReservas, email: string, asunto: string, cuerpo: string) {
  return tx.insert(notificacionCorreo).values({ destinatario: email, asunto, cuerpo, estado: 'PENDIENTE', intentos: 0 })
}

async function encolarCodigosReserva(tx: TransaccionReservas, reservaId: number, codigoReserva: string) {
  const origin = alias(ciudad, `codigo_reserva_origen_${reservaId}`)
  const destination = alias(ciudad, `codigo_reserva_destino_${reservaId}`)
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

async function encolarConfirmacionCompra(
  tx: TransaccionReservas,
  datos: { reservaId: number; codigoReserva: string; referenciaPago: string; totalPagado: number; metodoPago: 'SALDO' | 'TARJETA' },
) {
  const origin = alias(ciudad, `confirmacion_compra_origen_${datos.reservaId}`)
  const destination = alias(ciudad, `confirmacion_compra_destino_${datos.reservaId}`)
  const tickets = await tx.select({
    pasajeroId: pasajero.idPasajero, correo: pasajero.correo, nombres: pasajero.nombres, apellidos: pasajero.apellidos, codigoVuelo: vuelo.codigoVuelo,
    origen: origin.nombre, destino: destination.nombre, fechaSalida: vuelo.fechaSalida,
    horaSalida: vuelo.horaSalida, clase: tiquete.clase, silla: tiquete.numeroSilla,
  }).from(tiquete)
    .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
    .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(eq(tiquete.reservaCompraId, datos.reservaId), eq(tiquete.estado, 'ACTIVO')))
    .orderBy(asc(tiquete.idTiquete))
  if (!tickets.length) throw new Error('No encontramos tiquetes activos para enviar la confirmación de compra.')

  const pasajeros = new Map<number, { correo: string; nombre: string; tickets: ConfirmacionCompraCorreo['tickets'] }>()
  for (const ticket of tickets) {
    const pasajeroCorreo = ticket.correo.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pasajeroCorreo)) throw new Error(`El correo registrado de ${ticket.nombres} ${ticket.apellidos} no es válido.`)
    const pasajeroCompra = pasajeros.get(ticket.pasajeroId) ?? {
      correo: pasajeroCorreo,
      nombre: `${ticket.nombres} ${ticket.apellidos}`,
      tickets: [],
    }
    pasajeroCompra.tickets.push({
      pasajero: `${ticket.nombres} ${ticket.apellidos}`, codigoVuelo: ticket.codigoVuelo,
      origen: ticket.origen, destino: ticket.destino, fechaSalida: ticket.fechaSalida,
      horaSalida: ticket.horaSalida.slice(0, 5), clase: ticket.clase, silla: ticket.silla,
    })
    pasajeros.set(ticket.pasajeroId, pasajeroCompra)
  }
  const notificationIds: number[] = []
  for (const pasajeroCompra of pasajeros.values()) {
    const correo: ConfirmacionCompraCorreo = {
      clienteNombre: pasajeroCompra.nombre, codigoReserva: datos.codigoReserva,
      referenciaPago: datos.referenciaPago, totalPagado: datos.totalPagado,
      metodoPago: datos.metodoPago, tickets: pasajeroCompra.tickets,
    }
    const [notification] = await notificar(
      tx,
      pasajeroCompra.correo,
      `Compra confirmada · Reserva ${datos.codigoReserva}`,
      `${MARCADOR_COMPRA_CONFIRMADA}${JSON.stringify(correo)}`,
    ).returning({ id: notificacionCorreo.idNotificacion })
    if (!notification) throw new Error(`No fue posible encolar la confirmación de compra para ${pasajeroCompra.nombre}.`)
    notificationIds.push(notification.id)
  }
  return notificationIds
}
async function limpiarEstadoVisitanteSeguro() {
  try {
    await limpiarEstadoVisitante()
  } catch (error) {
    // The reservation or purchase is already committed; cleanup must not turn it into a false failure.
    console.error('No se pudo limpiar la intención de compra ya procesada', error)
  }
}

export async function crearReserva(form: FormData): Promise<{ success: boolean; message: string; reservaId?: number; requiereAutenticacion?: boolean }> {
  try {
    const parsed = operacionSchema.safeParse({ ...Object.fromEntries(form.entries()), viajeros: JSON.parse(String(form.get('viajeros') ?? '[]')) })
    if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los datos de los viajeros.' }
    const d = parsed.data
    const user = await obtenerUsuarioActual()
    if (!user) {
      await guardarReservaPendiente(d)
      return { success: true, requiereAutenticacion: true, message: 'Inicia sesión o crea una cuenta para confirmar tu reserva. Conservamos los datos de los viajeros.' }
    }
    if (user.rol !== 'cliente') return { success: false, message: 'Inicia sesión con una cuenta de cliente para crear una reserva.' }
    const result = await crearReservaPersistida(user.id, d)
    await limpiarEstadoVisitanteSeguro()
    revalidatePath('/mis-reservas')
    revalidatePath('/mis-vuelos')
    return { success: true, reservaId: result.id, message: `Reserva ${result.codigo} creada. Vence en 24 horas o dos horas antes del primer vuelo, lo que ocurra primero.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible crear la reserva.' } }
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
    revalidatePath('/mis-reservas'); return {success:true,message:'Reserva cancelada y cupos liberados.'}
  } catch(error) { return {success:false,message:error instanceof Error?error.message:'No fue posible cancelar la reserva.'} }
}

/** Cancela una compra completa y acredita el valor original a la billetera, en la misma transacción. */
export async function cancelarCompra(idReserva: number) {
  try {
    const user = await cliente()
    const id = idSchema.safeParse(idReserva)
    if (!id.success) return { success: false, message: 'La compra seleccionada no es válida.' }
    const result = await db.transaction(async (tx) => {
      const [purchase] = await tx.select().from(reservaCompra).where(and(eq(reservaCompra.idReservaCompra, id.data), eq(reservaCompra.clienteId, user.id))).for('update').limit(1)
      if (!purchase || purchase.tipo !== 'COMPRA' || purchase.estado !== 'PAGADA') throw new Error('Solo puedes cancelar una compra pagada que siga activa.')
      const tickets = await tx.select({ ticket: tiquete, fecha: vuelo.fechaSalida, hora: vuelo.horaSalida, zona: ciudad.zonaHoraria, estadoVuelo: vuelo.estado }).from(tiquete)
        .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
        .where(eq(tiquete.reservaCompraId, purchase.idReservaCompra)).for('update')
      if (!tickets.length || tickets.some((row) => row.ticket.estado !== 'ACTIVO' || row.estadoVuelo !== 'PROGRAMADO' || row.ticket.checkinEn)) throw new Error('Esta compra incluye un tiquete resuelto, un vuelo cancelado o realizado, o un check-in. Resuelve el vuelo desde la opción correspondiente.')
      const departures = tickets.map((row) => convertirHoraLocalAInstante(`${row.fecha}T${row.hora.slice(0, 5)}`, row.zona))
      if (departures.some((departure) => departure.getTime() - Date.now() < 60 * 60_000)) throw new Error('No se puede cancelar la compra con menos de 60 minutos para la salida.')
      const [account] = await tx.insert(cuentaFinanciera).values({ userId: user.id }).onConflictDoNothing().returning({ id: cuentaFinanciera.id })
      const [wallet] = account ? [account] : await tx.select({ id: cuentaFinanciera.id }).from(cuentaFinanciera).where(eq(cuentaFinanciera.userId, user.id)).for('update').limit(1)
      if (!wallet) throw new Error('No fue posible acceder a tu saldo.')
      const amount = tickets.reduce((sum, row) => sum + Number(row.ticket.valorPagado), 0)
      const reference = `REI-CAN-${purchase.idReservaCompra}-${randomUUID().slice(0, 8)}`
      const [credited] = await tx.update(cuentaFinanciera).set({ saldo: sql`${cuentaFinanciera.saldo} + ${amount}` }).where(eq(cuentaFinanciera.id, wallet.id)).returning({ saldo: cuentaFinanciera.saldo })
      if (!credited) throw new Error('No fue posible acreditar el reintegro.')
      await tx.insert(movimientoFinanciero).values({ cuentaId: wallet.id, tipo: 'REINTEGRO', valor: amount.toFixed(2), referencia: reference })
      await tx.update(reservaCompra).set({ estado: 'CANCELADA' }).where(eq(reservaCompra.idReservaCompra, purchase.idReservaCompra))
      await tx.update(tiquete).set({ estado: 'CANCELADO' }).where(and(eq(tiquete.reservaCompraId, purchase.idReservaCompra), eq(tiquete.estado, 'ACTIVO')))
      return { amount, saldo: Number(credited.saldo), reference }
    })
    await registrarActividad(user.id, 'COMPRA_CANCELADA', `${id.data}; REINTEGRO ${result.reference}; COP ${result.amount}`)
    revalidatePath('/mis-reservas'); revalidatePath('/mis-vuelos'); revalidatePath('/gestion-financiera/saldo')
    return { success: true, message: `Compra cancelada. COP ${result.amount.toLocaleString('es-CO')} reintegrados a tu saldo (saldo actual: COP ${result.saldo.toLocaleString('es-CO')}). Comprobante ${result.reference}.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible cancelar la compra. No se modificó el saldo.' } }
}

/** Acredita el importe original de tiquetes de vuelos cancelados; ya no ocupan cupos del vuelo. */
export async function reintegrarTiqueteCancelado(ticketId: number) {
  try {
    const user = await cliente()
    const id = idSchema.safeParse(ticketId)
    if (!id.success) return { success: false, message: 'El tiquete seleccionado no es válido.' }
    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo, passenger: pasajero })
        .from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
        .where(eq(tiquete.idTiquete, id.data)).for('update').limit(1)
      if (!row || row.purchase.clienteId !== user.id) throw new Error('No encontramos ese tiquete en tu cuenta.')
      if (row.ticket.estado !== 'ACTIVO' || row.purchase.estado !== 'PAGADA' || row.flight.estado !== 'CANCELADO') throw new Error('Este tiquete no tiene un reintegro pendiente por cancelación de vuelo.')
      const [account] = await tx.insert(cuentaFinanciera).values({ userId: user.id }).onConflictDoNothing().returning({ id: cuentaFinanciera.id })
      const [wallet] = account ? [account] : await tx.select({ id: cuentaFinanciera.id }).from(cuentaFinanciera).where(eq(cuentaFinanciera.userId, user.id)).for('update').limit(1)
      if (!wallet) throw new Error('No fue posible acceder a tu saldo.')
      const amount = Number(row.ticket.valorPagado)
      const reference = `REI-VUE-${row.ticket.idTiquete}-${randomUUID().slice(0, 8)}`
      const [credited] = await tx.update(cuentaFinanciera).set({ saldo: sql`${cuentaFinanciera.saldo} + ${amount}` }).where(eq(cuentaFinanciera.id, wallet.id)).returning({ saldo: cuentaFinanciera.saldo })
      if (!credited) throw new Error('No fue posible acreditar el reintegro.')
      await tx.insert(movimientoFinanciero).values({ cuentaId: wallet.id, tipo: 'REINTEGRO', valor: amount.toFixed(2), referencia: reference })
      await tx.update(tiquete).set({ estado: 'REINTEGRADO' }).where(and(eq(tiquete.idTiquete, row.ticket.idTiquete), eq(tiquete.estado, 'ACTIVO')))
      return { amount, saldo: Number(credited.saldo), reference, passenger: `${row.passenger.nombres} ${row.passenger.apellidos}`, code: row.purchase.codigoReserva }
    })
    await registrarActividad(user.id, 'TIQUETE_REINTEGRADO_CANCELACION_VUELO', `${result.code}; ${result.passenger}; ${result.reference}; COP ${result.amount}`)
    revalidatePath('/mis-reservas'); revalidatePath('/mis-vuelos'); revalidatePath('/gestion-financiera/saldo')
    return { success: true, message: `COP ${result.amount.toLocaleString('es-CO')} reintegrados para ${result.passenger}. Saldo: COP ${result.saldo.toLocaleString('es-CO')}. Comprobante ${result.reference}.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'El reintegro no se completó.' } }
}

/** Devuelve opciones de reemplazo que cubren toda la compra afectada, conservando la tarifa original. */
export async function consultarOpcionesReubicacion(reservaId: number) {
  const user = await cliente()
  const id = idSchema.parse(reservaId)
  const tickets = await db.select({ ticket: tiquete, flight: vuelo })
    .from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .where(and(eq(tiquete.reservaCompraId, id), eq(reservaCompra.clienteId, user.id), eq(tiquete.estado, 'ACTIVO'), eq(vuelo.estado, 'CANCELADO')))
  if (!tickets.length) throw new Error('No hay tiquetes pendientes de reubicación para esta compra.')
  const firstFlight = tickets[0].flight
  if (tickets.some(({ flight }) => flight.idCiudadOrigen !== firstFlight.idCiudadOrigen || flight.idCiudadDestino !== firstFlight.idCiudadDestino || flight.idVuelo !== firstFlight.idVuelo)) {
    return { tickets: tickets.map(({ ticket }) => ({ id: ticket.idTiquete, silla: ticket.numeroSilla, clase: ticket.clase, valor: Number(ticket.valorPagado) })), opcionesPorTicket: await Promise.all(tickets.map(async ({ ticket }) => ({ ticketId: ticket.idTiquete, vuelos: await vuelosAlternativos(ticket.vueloId, ticket.clase) }))) }
  }
  return { tickets: tickets.map(({ ticket }) => ({ id: ticket.idTiquete, silla: ticket.numeroSilla, clase: ticket.clase, valor: Number(ticket.valorPagado) })), opciones: await vuelosAlternativos(firstFlight.idVuelo, tickets[0].ticket.clase) }
}

async function vuelosAlternativos(vueloOrigenId: number, clase: string) {
  const source = await vueloConZona(vueloOrigenId)
  if (!source) return []
  const destinationAlias = alias(ciudad, `destino_reubicacion_${vueloOrigenId}`)
  const flights = await db.select({ flight: vuelo, origin: ciudad.nombre, zone: ciudad.zonaHoraria, destination: destinationAlias.nombre })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destinationAlias, eq(destinationAlias.idCiudad, vuelo.idCiudadDestino))
    .where(and(eq(vuelo.estado, 'PROGRAMADO'), eq(vuelo.idCiudadOrigen, source.vuelo.idCiudadOrigen), eq(vuelo.idCiudadDestino, source.vuelo.idCiudadDestino), gte(vuelo.fechaSalida, fechaHoyEnBogota())))
    .orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida))
  const occupancy = await obtenerOcupacionVuelos(flights.map(({ flight }) => flight.idVuelo))
  return flights.filter(({ flight, zone }) => {
    const occupied = occupancy.get(flight.idVuelo)?.[clase as 'PRIMERA' | 'ECONOMICA'] ?? 0
    const capacity = clase === 'PRIMERA' ? flight.capacidadPrimera : flight.capacidadEconomica
    const departure = convertirHoraLocalAInstante(`${flight.fechaSalida}T${flight.horaSalida.slice(0, 5)}`, zone)
    return occupied < capacity && flight.idVuelo !== vueloOrigenId && cumpleAnticipacionMinima(departure)
  }).map(({ flight, origin, destination }) => ({ id: flight.idVuelo, codigo: flight.codigoVuelo, fecha: flight.fechaSalida, hora: flight.horaSalida, origen: origin, destino: destination, disponibles: Math.max(0, (clase === 'PRIMERA' ? flight.capacidadPrimera : flight.capacidadEconomica) - (occupancy.get(flight.idVuelo)?.[clase as 'PRIMERA' | 'ECONOMICA'] ?? 0)), tarifa: Number(clase === 'PRIMERA' ? flight.costoPrimera : flight.costoEconomica), clase }))
}

export async function reubicarTiquete(ticketId: number, vueloDestinoId: number) {
  try {
    const user = await cliente()
    const ticketParsed = idSchema.safeParse(ticketId), flightParsed = idSchema.safeParse(vueloDestinoId)
    if (!ticketParsed.success || !flightParsed.success) return { success: false, message: 'El tiquete o vuelo seleccionado no es válido.' }
    const replacementCode = codigo('CMP')
    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select({ ticket: tiquete, purchase: reservaCompra, oldFlight: vuelo }).from(tiquete)
        .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
        .where(eq(tiquete.idTiquete, ticketParsed.data)).for('update').limit(1)
      if (!row || row.purchase.clienteId !== user.id || row.purchase.estado !== 'PAGADA' || row.ticket.estado !== 'ACTIVO' || row.oldFlight.estado !== 'CANCELADO') throw new Error('Este tiquete ya fue resuelto o no está disponible para reubicación.')
      const source = await vueloConZona(row.oldFlight.idVuelo, tx)
      const destination = await vueloConZona(flightParsed.data, tx)
      if (!source || !destination || destination.vuelo.estado !== 'PROGRAMADO' || destination.vuelo.idCiudadOrigen !== row.oldFlight.idCiudadOrigen || destination.vuelo.idCiudadDestino !== row.oldFlight.idCiudadDestino || !cumpleAnticipacionMinima(horarioVuelo(destination))) throw new Error('Selecciona un vuelo con más de dos horas de anticipación y el mismo origen y destino.')
      const flightRows = await obtenerVuelosBloqueados(tx, [destination.vuelo.idVuelo])
      const lockedFlight = flightRows[0]
      const seat = await asignarSillas(tx, lockedFlight, row.ticket.clase as 'PRIMERA' | 'ECONOMICA', [row.ticket.pasajeroId])
      const [replacement] = await tx.insert(reservaCompra).values({ codigoReserva: replacementCode, clienteId: user.id, tipo: 'COMPRA', tipoTrayecto: 'UNICO', estado: 'PAGADA', valorTotal: row.ticket.valorPagado, reemplazaReservaId: row.purchase.idReservaCompra }).returning({ id: reservaCompra.idReservaCompra })
      const [newTicket] = await tx.insert(tiquete).values({ reservaCompraId: replacement.id, pasajeroId: row.ticket.pasajeroId, vueloId: destination.vuelo.idVuelo, tramo: row.ticket.tramo, clase: row.ticket.clase, numeroSilla: seat[0], estado: 'ACTIVO', valorPagado: row.ticket.valorPagado, tiqueteOrigenId: row.ticket.idTiquete }).returning({ id: tiquete.idTiquete })
      await tx.update(tiquete).set({ estado: 'REUBICADO' }).where(eq(tiquete.idTiquete, row.ticket.idTiquete))
      await encolarCodigosReserva(tx, replacement.id, replacementCode)
      return { id: newTicket.id, code: replacementCode, flight: destination.vuelo.codigoVuelo, seat: seat[0], passengerId: row.ticket.pasajeroId, passengerCode: row.purchase.codigoReserva }
    })
    await registrarActividad(user.id, 'TIQUETE_REUBICADO', `${result.passengerCode} → ${result.code}; ${result.flight}; silla ${result.seat}`)
    revalidatePath('/mis-reservas'); revalidatePath('/mis-vuelos')
    return { success: true, message: `Tiquete reubicado al vuelo ${result.flight}. Nueva silla ${result.seat}, compra ${result.code}.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible completar la reubicación.' } }
}

async function cambiarSillaPropia(ticketId: number, newSeat: number | null, userId: string) {
  try {
    const parsed = idSchema.safeParse(ticketId)
    if (!parsed.success || (newSeat !== null && (!Number.isSafeInteger(newSeat) || newSeat < 1))) return { success: false, message: 'La selección de silla no es válida.' }
    const result = await db.transaction(async (tx) => {
      const [owner] = await tx.select({ vueloId: tiquete.vueloId }).from(tiquete).where(eq(tiquete.idTiquete, parsed.data)).limit(1)
      if (!owner) throw new Error('No encontramos ese tiquete.')
      await tx.select({ id: vuelo.idVuelo }).from(vuelo).where(eq(vuelo.idVuelo, owner.vueloId)).for('update').limit(1)
      const [row] = await tx.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo }).from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
        .where(eq(tiquete.idTiquete, parsed.data)).for('update').limit(1)
      if (!row || row.purchase.clienteId !== userId || row.purchase.tipo !== 'COMPRA' || row.purchase.estado !== 'PAGADA' || row.ticket.estado !== 'ACTIVO') throw new Error('Este tiquete no está disponible para cambiar de silla.')
      if (row.ticket.checkinEn) throw new Error('Después del check-in no se permiten cambios de silla.')
      if (row.flight.estado !== 'PROGRAMADO') throw new Error('Solo puedes cambiar sillas de vuelos programados.')
      if (newSeat === null || newSeat === row.ticket.numeroSilla) {
        await tx.update(tiquete).set({ sillaConfirmada: true }).where(eq(tiquete.idTiquete, row.ticket.idTiquete))
        return { seat: row.ticket.numeroSilla, changed: false }
      }
      if (row.ticket.cambiosSilla >= 1) throw new Error('Ya usaste el único cambio de silla permitido; aún puedes confirmar la silla actual.')
      const [source] = await tx.select({ origin: vuelo.idCiudadOrigen }).from(vuelo).where(eq(vuelo.idVuelo, row.flight.idVuelo)).limit(1)
      const [flight] = await tx.select().from(vuelo).where(eq(vuelo.idVuelo, row.flight.idVuelo)).limit(1)
      const min = row.ticket.clase === 'PRIMERA' ? 1 : flight.capacidadPrimera + 1
      const max = row.ticket.clase === 'PRIMERA' ? flight.capacidadPrimera : flight.capacidadPrimera + flight.capacidadEconomica
      if (newSeat < min || newSeat > max) throw new Error('Solo puedes elegir sillas de la misma clase comprada.')
      const [occupant] = await tx.select({ id: tiquete.idTiquete }).from(tiquete).where(and(eq(tiquete.vueloId, row.flight.idVuelo), eq(tiquete.numeroSilla, newSeat), eq(tiquete.estado, 'ACTIVO'))).limit(1)
      if (occupant) throw new Error('Esa silla acaba de ser ocupada. Actualiza el mapa e intenta otra silla.')
      await tx.update(tiquete).set({ numeroSilla: newSeat, sillaConfirmada: true, cambiosSilla: row.ticket.cambiosSilla + 1 }).where(eq(tiquete.idTiquete, row.ticket.idTiquete))
      return { seat: newSeat, changed: true }
    })
    await registrarActividad(userId, result.changed ? 'SILLA_CAMBIADA' : 'SILLA_CONFIRMADA', `${parsed.data}; silla ${result.seat}`)
    revalidatePath('/mis-reservas'); revalidatePath('/mis-vuelos')
    return { success: true, message: result.changed ? `Silla cambiada a ${result.seat}.` : `Silla ${result.seat} confirmada.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible actualizar la silla.' } }
}

export async function confirmarOActualizarSilla(ticketId: number, newSeat: number | null) {
  const user = await cliente()
  return cambiarSillaPropia(ticketId, newSeat, user.id)
}

async function limitarSolicitudesOtpCheckin(tx: TransaccionReservas, ticketId: number) {
  const identificador = `checkin-otp:${ticketId}`
  const [actual] = await tx.select().from(intentoLogin).where(eq(intentoLogin.identificador, identificador)).for('update').limit(1)
  const ahora = new Date()
  if (actual?.bloqueadoHasta && actual.bloqueadoHasta > ahora) return 'Has solicitado varios códigos. Intenta de nuevo en 15 minutos.'
  const transcurrido = actual ? ahora.getTime() - actual.updatedAt.getTime() : Number.POSITIVE_INFINITY
  if (transcurrido < 60_000) return 'Espera un minuto antes de solicitar otro código de verificación.'
  const intentos = actual && transcurrido < 15 * 60_000 ? actual.intentos + 1 : 1
  const bloqueadoHasta = intentos >= 3 ? new Date(ahora.getTime() + 15 * 60_000) : null
  await tx.insert(intentoLogin).values({ identificador, intentos, bloqueadoHasta, updatedAt: ahora }).onConflictDoUpdate({
    target: intentoLogin.identificador,
    set: { intentos, bloqueadoHasta, updatedAt: ahora },
  })
  return undefined
}

function disponibilidadTiqueteVisitante(row: Awaited<ReturnType<typeof consultarTiquetesCheckinVisitante>>[number], ahora: Date, aperturaHoras: number, cierreMinutos: number) {
  if (row.ticket.checkinEn) return { eligible: false, message: 'El check-in para este tiquete ya fue realizado previamente.' }
  if (row.flight.estado !== 'PROGRAMADO') return { eligible: false, message: 'El vuelo seleccionado ya ha sido completado o fue cancelado.' }
  const salida = horarioVuelo({ vuelo: row.flight, zonaOrigen: row.zone })
  if (ahora < new Date(salida.getTime() - aperturaHoras * 60 * 60_000)) {
    return { eligible: false, message: 'La ventana de check-in para este vuelo aún no se encuentra abierta (disponible 24h antes del despegue).' }
  }
  if (ahora >= new Date(salida.getTime() - cierreMinutos * 60_000)) return { eligible: false, message: 'La ventana de check-in para este vuelo ya se cerró.' }
  return { eligible: true, message: undefined }
}

export async function buscarTiquetesCheckinVisitante(codigoReserva: string, documento: string): Promise<ResultadoBusquedaCheckinVisitante> {
  const codigoNormalizado = typeof codigoReserva === 'string' ? codigoReserva.trim().toUpperCase() : ''
  const documentoNormalizado = typeof documento === 'string' ? normalizarDocumentoCheckin(documento) : ''
  if (!codigoNormalizado || !documentoNormalizado) return { success: false, message: 'Ingresa el código de reserva y el número de identificación del pasajero.' }
  if (!/^SGTA-[A-Z0-9-]{8,60}$/.test(codigoNormalizado) || documentoNormalizado.length > 40) {
    return { success: false, message: 'El código de reserva o el número de identificación no tienen un formato válido.' }
  }
  try {
    const rows = await consultarTiquetesCheckinVisitante(codigoNormalizado, documentoNormalizado)
    if (!rows.length) return { success: false, message: 'No se encontró una reserva activa que coincida con el código y número de documento ingresados.' }
    const [aperturaHoras, cierreMinutos] = await Promise.all([
      obtenerParametroNumerico('CHECKIN_APERTURA_HORAS', 24),
      obtenerParametroNumerico('CHECKIN_CIERRE_MINUTOS', 60),
    ])
    const ahora = new Date()
    return {
      success: true,
      tiquetes: rows.map((row) => {
        const disponibilidad = disponibilidadTiqueteVisitante(row, ahora, aperturaHoras, cierreMinutos)
        const salida = horarioVuelo({ vuelo: row.flight, zonaOrigen: row.zone })
        return {
          id: row.ticket.idTiquete, flight: row.flight.codigoVuelo, origin: row.origin, destination: row.destination,
          departure: new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: row.zone }).format(salida),
          seat: row.ticket.numeroSilla, className: row.ticket.clase,
          eligible: disponibilidad.eligible, message: disponibilidad.message,
        }
      }),
    }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible consultar los tiquetes.' }
  }
}

export async function solicitarOtpCheckinVisitante(codigoReserva: string, documento: string, ticketId: number): Promise<ResultadoSolicitudOtpCheckinVisitante> {
  const codigoNormalizado = typeof codigoReserva === 'string' ? codigoReserva.trim().toUpperCase() : ''
  const documentoNormalizado = typeof documento === 'string' ? normalizarDocumentoCheckin(documento) : ''
  const ticketIdParsed = idSchema.safeParse(ticketId)
  if (!codigoNormalizado || !documentoNormalizado || !ticketIdParsed.success) {
    return { success: false, message: 'Ingresa el código de reserva, el documento del pasajero y selecciona un tiquete.' }
  }
  if (!/^SGTA-[A-Z0-9-]{8,60}$/.test(codigoNormalizado) || documentoNormalizado.length > 40) {
    return { success: false, message: 'El código de reserva o el número de identificación no tienen un formato válido.' }
  }

  const challenge = nuevoRetoOtp()
  try {
    const solicitud = await db.transaction(async (tx) => {
      const [lockedTicket] = await tx.select({ id: tiquete.idTiquete }).from(tiquete)
        .where(eq(tiquete.idTiquete, ticketIdParsed.data)).for('update').limit(1)
      if (!lockedTicket) return { kind: 'error' as const, message: 'No se encontró una reserva activa que coincida con el código y número de documento ingresados.' }
      const rows = await consultarTiquetesCheckinVisitante(codigoNormalizado, documentoNormalizado, tx)
      const row = rows.find((item) => item.ticket.idTiquete === ticketIdParsed.data)
      if (!row) return { kind: 'error' as const, message: 'No se encontró una reserva activa que coincida con el código y número de documento ingresados.' }
      const [aperturaHoras, cierreMinutos] = await Promise.all([
        obtenerParametroNumerico('CHECKIN_APERTURA_HORAS', 24),
        obtenerParametroNumerico('CHECKIN_CIERRE_MINUTOS', 60),
      ])
      const disponibilidad = disponibilidadTiqueteVisitante(row, new Date(), aperturaHoras, cierreMinutos)
      if (!disponibilidad.eligible) return { kind: 'error' as const, message: disponibilidad.message! }

      // pasajero.userId identifies the customer account that owns/manages the traveler record;
      // it is set to the purchaser for every traveler in a booking and cannot identify the person.
      const documentoPasajero = normalizarDocumentoCheckin(row.passenger.documento)
      const [identidadComprador] = await tx.select({ userId: perfil.userId }).from(perfil)
        .where(and(
          eq(perfil.userId, row.purchase.clienteId),
          sql`upper(regexp_replace(${perfil.numeroDocumento}, '[^A-Za-z0-9]', '', 'g')) = ${documentoPasajero}`,
        )).limit(1)
      if (identidadComprador) return { kind: 'comprador' as const }

      const email = row.passenger.correo.trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { kind: 'error' as const, message: 'El correo registrado del pasajero no es válido. Contacta al comprador para actualizarlo.' }
      const rateLimitMessage = await limitarSolicitudesOtpCheckin(tx, row.ticket.idTiquete)
      if (rateLimitMessage) return { kind: 'error' as const, message: rateLimitMessage }

      const otp = await crearOtp(
        tx, challenge, 'checkin', String(row.ticket.idTiquete), email,
        `${row.passenger.nombres} ${row.passenger.apellidos}`,
        { reservationCode: row.purchase.codigoReserva, passengerId: String(row.passenger.idPasajero) },
      )
      return { kind: 'otp' as const, email, name: otp.data.name, code: otp.code }
    })

    if (solicitud.kind === 'comprador') {
      return { success: false, requiereLogin: true, message: 'Como comprador titular de esta reserva, por favor inicia sesión para gestionar el check-in.' }
    }
    if (solicitud.kind === 'error') return { success: false, message: solicitud.message }

    try {
      await enviarOtp(solicitud.email, solicitud.name, solicitud.code, 'checkin')
    } catch (error) {
      if (error instanceof EntregaCorreoIncierta) {
        return { success: true, challenge, correoEnmascarado: enmascararCorreo(solicitud.email), message: 'No pudimos confirmar la entrega. Si recibes el correo, ingresa el código; si no llega, solicita uno nuevo después de un minuto.' }
      }
      await eliminarOtp(challenge)
      console.error('Error enviando el OTP de check-in al pasajero', error)
      return { success: false, message: 'No pudimos enviar el código de verificación. Inténtalo de nuevo en un momento.' }
    }
    return { success: true, challenge, correoEnmascarado: enmascararCorreo(solicitud.email), message: 'Enviamos el código de verificación a tu correo.' }
  } catch (error) {
    console.error('Error preparando OTP de check-in visitante', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible iniciar la verificación del check-in.' }
  }
}

export async function confirmarCheckinVisitante(challenge: string, codigoOtp: string): Promise<ResultadoConfirmacionCheckinVisitante> {
  if (typeof challenge !== 'string' || !/^[a-f0-9]{64}$/.test(challenge)
    || typeof codigoOtp !== 'string' || !/^\d{6}$/.test(codigoOtp.trim())) {
    return { success: false, message: 'Ingresa el código de seis dígitos que enviamos a tu correo.' }
  }

  const otp = await verificarOtp(challenge, codigoOtp.trim(), 'checkin')
  if ('error' in otp) return { success: false, message: otp.error ?? 'No se pudo validar el código de verificación.' }
  const ticketId = Number(otp.data.subjectId)
  const reservationCode = otp.data.metadata?.reservationCode
  const passengerId = Number(otp.data.metadata?.passengerId)
  if (!Number.isSafeInteger(ticketId) || ticketId <= 0 || !reservationCode
    || !Number.isSafeInteger(passengerId) || passengerId <= 0) {
    return { success: false, message: 'La verificación venció o no es válida. Inicia el proceso de nuevo.' }
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [lockedTicket] = await tx.select({ id: tiquete.idTiquete }).from(tiquete)
        .where(eq(tiquete.idTiquete, ticketId)).for('update').limit(1)
      if (!lockedTicket) throw new Error('No se encontró el tiquete asociado a esta verificación.')

      const destination = alias(ciudad, `checkin_otp_destino_${ticketId}`)
      const [row] = await tx.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo, passenger: pasajero, origin: ciudad.nombre, zone: ciudad.zonaHoraria, destination: destination.nombre })
        .from(tiquete)
        .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
        .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
        .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
        .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
        .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
        .where(and(
          eq(tiquete.idTiquete, ticketId), eq(tiquete.pasajeroId, passengerId),
          eq(reservaCompra.codigoReserva, reservationCode), eq(reservaCompra.tipo, 'COMPRA'),
          eq(reservaCompra.estado, 'PAGADA'), eq(tiquete.estado, 'ACTIVO'),
        )).limit(1)
      if (!row) throw new Error('No se encontró una reserva activa que coincida con el código y número de documento ingresados.')
      if (row.passenger.correo.trim().toLowerCase() !== otp.data.email.trim().toLowerCase()) {
        throw new Error('El correo del pasajero cambió. Inicia nuevamente la verificación.')
      }
      if (row.ticket.checkinEn) throw new Error('El check-in para este tiquete ya fue realizado previamente.')
      if (row.flight.estado !== 'PROGRAMADO') throw new Error('El vuelo seleccionado ya ha sido completado o fue cancelado.')

      const [aperturaHoras, cierreMinutos] = await Promise.all([
        obtenerParametroNumerico('CHECKIN_APERTURA_HORAS', 24),
        obtenerParametroNumerico('CHECKIN_CIERRE_MINUTOS', 60),
      ])
      const disponibilidad = disponibilidadTiqueteVisitante(row, new Date(), aperturaHoras, cierreMinutos)
      if (!disponibilidad.eligible) throw new Error(disponibilidad.message)

      const [updated] = await tx.update(tiquete).set({ checkinEn: new Date(), sillaConfirmada: true })
        .where(and(eq(tiquete.idTiquete, ticketId), eq(tiquete.estado, 'ACTIVO'), sql`${tiquete.checkinEn} is null`))
        .returning({ id: tiquete.idTiquete })
      if (!updated) throw new Error('El check-in para este tiquete ya fue realizado previamente.')

      const boardingToken = createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? 'sgta-pasabordo')
        .update(`${ticketId}:${row.passenger.documento}`).digest('hex')
      await tx.update(tiquete).set({ pdfPasabordo: boardingToken }).where(eq(tiquete.idTiquete, ticketId))
      const departure = horarioVuelo({ vuelo: row.flight, zonaOrigen: row.zone })
      const fechaSalida = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: row.zone }).format(departure)
      const horaSalida = new Intl.DateTimeFormat('es-CO', { hour: '2-digit', minute: '2-digit', timeZone: row.zone }).format(departure)
      const baseUrl = (process.env.BETTER_AUTH_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
      const [notification] = await tx.insert(notificacionCorreo).values({
        destinatario: row.passenger.correo.trim().toLowerCase(),
        asunto: `Pasabordo ${row.flight.codigoVuelo} · ${row.purchase.codigoReserva}`,
        cuerpo: [
          `Hola ${row.passenger.nombres} ${row.passenger.apellidos}. Tu check-in está confirmado.`,
          `Vuelo ${row.flight.codigoVuelo}: ${row.origin} → ${row.destination}.`,
          `Fecha de salida: ${fechaSalida}. Hora local: ${horaSalida} (${row.zone}).`,
          `Clase ${row.ticket.clase}; silla ${row.ticket.numeroSilla}; reserva ${row.purchase.codigoReserva}.`,
          'Presenta el pasabordo PDF adjunto en la puerta de abordaje.',
          `Descarga tu pasabordo: ${baseUrl}${linkPasabordo(ticketId, boardingToken)}`,
        ].join('\n'),
        estado: 'PENDIENTE', intentos: 0,
      }).returning({ id: notificacionCorreo.idNotificacion })
      if (!notification) throw new Error('No fue posible preparar el envío del pasabordo.')
      await tx.delete(verification).where(eq(verification.id, otp.rowId))
      return { notificationId: notification.id, boardingToken }
    })

    await procesarNotificacionInmediata(result.notificationId)
    revalidatePath('/check-in')
    return {
      success: true,
      message: 'Check-in confirmado. Tu pasabordo también se envió al correo del pasajero.',
      pasabordo: { id: ticketId, token: result.boardingToken, url: linkPasabordo(ticketId, result.boardingToken) },
    }
  } catch (error) {
    console.error('Error completando check-in de visitante con OTP', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible completar el check-in.' }
  }
}

async function completarCheckinPropio(codigoReserva: string, ticketIds: number[], usuario: { id: string; email: string; nombre: string }) {
  try {
    if (typeof codigoReserva !== 'string' || !codigoReserva.trim()) return { success: false, message: 'Ingresa el número de reserva para confirmar el check-in.' }
    const normalizedToken = codigoReserva.trim().toUpperCase()
    if (!/^SGTA-[A-Z0-9-]{8,60}$/.test(normalizedToken)) return { success: false, message: 'El número de reserva no tiene un formato válido.' }
    if (!Array.isArray(ticketIds) || ticketIds.length < 1 || ticketIds.length > 20 || ticketIds.some((id) => !Number.isSafeInteger(id) || id <= 0)) return { success: false, message: 'Selecciona uno o más tiquetes válidos para hacer check-in.' }
    const result = await db.transaction(async (tx) => {
      const destination = alias(ciudad, `checkin_confirmar_destino_${ticketIds[0]}`)
      const rows = await tx.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo, passenger: pasajero, origin: ciudad.nombre, zone: ciudad.zonaHoraria, destination: destination.nombre })
        .from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
        .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
        .where(inArray(tiquete.idTiquete, ticketIds)).for('update')
      if (rows.length !== ticketIds.length) throw new Error('No encontramos uno o más tiquetes seleccionados.')
      for (const row of rows) {
        if (row.purchase.clienteId !== usuario.id && row.passenger.userId !== usuario.id) throw new Error('El tiquete no pertenece a tu cuenta ni a un viajero asociado.')
        if (row.purchase.codigoReserva !== normalizedToken) throw new Error('El número de reserva no corresponde a los tiquetes seleccionados.')
        if (row.purchase.tipo !== 'COMPRA' || row.purchase.estado !== 'PAGADA' || row.ticket.estado !== 'ACTIVO') throw new Error('El check-in aplica solo a tiquetes comprados, vigentes y no reintegrados.')
        if (row.flight.estado !== 'PROGRAMADO') throw new Error(row.flight.estado === 'CANCELADO' ? 'El vuelo fue cancelado. Resuelve el reintegro o reubicación desde Mis vuelos.' : 'El vuelo ya se realizó.')
        if (row.ticket.checkinEn) continue
        await validarVentanaCheckin({ vuelo: row.flight, zonaOrigen: row.zone })
      }
      const completed: number[] = []
      const notificationIds: number[] = []
      for (const row of rows) {
        if (!row.ticket.checkinEn) {
          const checkedAt = new Date()
          const [updated] = await tx.update(tiquete).set({ checkinEn: checkedAt, sillaConfirmada: true }).where(and(eq(tiquete.idTiquete, row.ticket.idTiquete), eq(tiquete.estado, 'ACTIVO'))).returning({ id: tiquete.idTiquete })
          if (!updated) throw new Error('El tiquete cambió de estado. Actualiza la página e inténtalo de nuevo.')
          const boardingToken = createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? 'sgta-pasabordo').update(`${row.ticket.idTiquete}:${row.passenger.documento}`).digest('hex')
          await tx.update(tiquete).set({ pdfPasabordo: boardingToken }).where(eq(tiquete.idTiquete, row.ticket.idTiquete))
          const salida = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zone)
          const fechaSalida = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: row.zone }).format(salida)
          const horaSalida = new Intl.DateTimeFormat('es-CO', { hour: '2-digit', minute: '2-digit', timeZone: row.zone }).format(salida)
          const baseUrl = (process.env.BETTER_AUTH_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
          const [notification] = await tx.insert(notificacionCorreo).values({
            destinatario: row.passenger.correo,
            asunto: `Pasabordo ${row.flight.codigoVuelo} · ${row.purchase.codigoReserva}`,
            cuerpo: [
              `Hola ${row.passenger.nombres} ${row.passenger.apellidos}. Tu check-in está confirmado.`,
              `Vuelo ${row.flight.codigoVuelo}: ${row.origin} → ${row.destination}.`,
              `Fecha de salida: ${fechaSalida}. Hora local: ${horaSalida} (${row.zone}).`,
              `Clase ${row.ticket.clase}; silla ${row.ticket.numeroSilla}; reserva ${row.purchase.codigoReserva}.`,
              'Presenta el pasabordo PDF adjunto en la puerta de abordaje.',
              `Descarga tu pasabordo: ${baseUrl}${linkPasabordo(row.ticket.idTiquete, boardingToken)}`,
            ].join('\n'),
            estado: 'PENDIENTE', intentos: 0,
          }).returning({ id: notificacionCorreo.idNotificacion })
          if (notification) notificationIds.push(notification.id)
        }
        completed.push(row.ticket.idTiquete)
      }
      const pasabordos = completed.map((id) => {
        const ticket = rows.find((row) => row.ticket.idTiquete === id)!
        const boardingToken = ticket.ticket.pdfPasabordo ?? createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? 'sgta-pasabordo').update(`${id}:${ticket.passenger.documento}`).digest('hex')
        return { id, token: boardingToken, url: `${process.env.BETTER_AUTH_URL ?? ''}${linkPasabordo(id, boardingToken)}` }
      })
      return { pasabordos, notificationIds }
    })
    await Promise.all(result.notificationIds.map((notificationId) => procesarNotificacionInmediata(notificationId)))
    revalidatePath('/check-in'); revalidatePath('/mis-vuelos'); revalidatePath('/mis-reservas')
    return { success: true, message: `Check-in confirmado para ${result.pasabordos.length} tiquete(s). Ya puedes descargar el pasabordo.`, pasabordos: result.pasabordos }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible completar el check-in.' } }
}

export async function completarCheckin(codigoReserva: string, ticketIds: number[]) {
  const user = await clienteParaCheckin()
  return completarCheckinPropio(codigoReserva, ticketIds, user)
}

export async function completarCheckinCliente(codigoReserva: string, ticketIds: number[]) {
  const user = await clienteParaCheckin()
  return completarCheckinPropio(codigoReserva, ticketIds, user)
}

export async function obtenerRecomendaciones() {
  const user = await cliente()
  const routes = new Map<string, { origin: number; destination: number; count: number }>()
  const destination = alias(ciudad, 'recomendados_destino')
  const [searched, purchased, flights] = await Promise.all([
    db.select({ origin: busquedaRegistrada.idCiudadOrigen, destination: busquedaRegistrada.idCiudadDestino }).from(busquedaRegistrada).where(eq(busquedaRegistrada.userId, user.id)).orderBy(desc(busquedaRegistrada.createdAt)).limit(100),
    db.select({ origin: vuelo.idCiudadOrigen, destination: vuelo.idCiudadDestino }).from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).where(and(eq(reservaCompra.clienteId, user.id), eq(reservaCompra.tipo, 'COMPRA'))).orderBy(desc(tiquete.createdAt)).limit(100),
    db.select({ flight: vuelo, origin: ciudad.nombre, destination: destination.nombre, destinationImage: destination.imagenUrl, originZone: ciudad.zonaHoraria, destinationZone: destination.zonaHoraria }).from(vuelo)
      .innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
      .where(and(eq(vuelo.estado, 'PROGRAMADO'), gte(vuelo.fechaSalida, fechaHoyEnBogota()))).orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)).limit(100),
  ])
  for (const row of searched) if (row.origin && row.destination) { const key = `${row.origin}:${row.destination}`; const route = routes.get(key) ?? { origin: row.origin, destination: row.destination, count: 0 }; route.count += 1; routes.set(key, route) }
  for (const row of purchased) { const key = `${row.origin}:${row.destination}`; const route = routes.get(key) ?? { origin: row.origin, destination: row.destination, count: 0 }; route.count += 2; routes.set(key, route) }
  const popular = [...routes.values()].sort((a, b) => b.count - a.count)
  const filters = popular.slice(0, 4).map((row) => ({ origin: row.origin, destination: row.destination }))
  const future = flights.filter((row) => cumpleAnticipacionMinima(horarioVuelo({ vuelo: row.flight, zonaOrigen: row.originZone })))
  const occupancy = await obtenerOcupacionVuelos(future.map(({ flight }) => flight.idVuelo))
  const available = future.filter(({ flight }) => { const booked = occupancy.get(flight.idVuelo) ?? { PRIMERA: 0, ECONOMICA: 0 }; return flight.capacidadPrimera > booked.PRIMERA || flight.capacidadEconomica > booked.ECONOMICA })
  const selected = filters.length ? available.filter(({ flight }) => filters.some((r) => r.origin === flight.idCiudadOrigen && r.destination === flight.idCiudadDestino)) : available
  const rows = (selected.length ? selected : (filters.length ? [] : available)).slice(0, 8)
  const promos = rows.length
    ? await db.select({ promo: promocion, title: noticia.titulo }).from(promocion)
      .innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(inArray(promocion.idVuelo, rows.map(({ flight }) => flight.idVuelo)), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0)))
    : []
  const recommended = rows.map(({ flight, origin, destination: cityTo, destinationImage, originZone, destinationZone }) => {
    const occupied = occupancy.get(flight.idVuelo) ?? { PRIMERA: 0, ECONOMICA: 0 }
    const promotions = promos.filter(({ promo }) => promo.idVuelo === flight.idVuelo).flatMap(({ promo, title }) => {
      const match = /^Promoción \[CLASE=(PRIMERA_CLASE|CLASE_ECONOMICA)\]/.exec(title)
      const base = match?.[1] === 'PRIMERA_CLASE' ? Number(flight.costoPrimera) : Number(flight.costoEconomica)
      return match ? [{ id: promo.idPromocion, className: match[1], title, price: calcularPrecioPromocional(base, Number(promo.valorPromocional), title), seats: promo.cuposDisponibles }] : []
    })
    return {
      id: flight.idVuelo, code: flight.codigoVuelo, origin, destination: cityTo, destinationImage,
      date: flight.fechaSalida, time: flight.horaSalida, arrivalDate: flight.fechaLlegada, arrivalTime: flight.horaLlegada,
      duration: flight.duracionMinutos, zoneOrigin: originZone, zoneDestination: destinationZone,
      seatsFirst: Math.max(0, flight.capacidadPrimera - occupied.PRIMERA),
      seatsEconomy: Math.max(0, flight.capacidadEconomica - occupied.ECONOMICA),
      priceFirst: Number(flight.costoPrimera), priceEconomy: Number(flight.costoEconomica), promotions,
    }
  })
  return { personalized: filters.length > 0, flights: recommended, searchFallback: recommended.length === 0 }
}

async function consultarTiquetesCheckin(input: { codigo?: string; documento?: string; userId: string }) {
  const code = input.codigo?.trim().toUpperCase() ?? ''
  const document = input.documento?.trim().replace(/[^A-Za-z0-9]/g, '').toUpperCase() ?? ''
  if (Boolean(code) && Boolean(document)) throw new Error('Ingresa el código de reserva o el documento del viajero, no ambos.')
  const passenger = alias(pasajero, 'checkin_busqueda_pasajero')
  const destination = alias(ciudad, 'checkin_busqueda_destino')
  const conditions = [
    or(eq(reservaCompra.clienteId, input.userId), eq(passenger.userId, input.userId))!,
    eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA'), eq(tiquete.estado, 'ACTIVO'), eq(vuelo.estado, 'PROGRAMADO'),
  ]
  if (code) conditions.push(eq(reservaCompra.codigoReserva, code))
  const query = db.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo, traveler: passenger, origin: ciudad.nombre, destination: destination.nombre, zone: ciudad.zonaHoraria }).from(tiquete)
    .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(passenger, eq(passenger.idPasajero, tiquete.pasajeroId))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
  const rows = await query.where(and(...conditions)).orderBy(desc(vuelo.fechaSalida)).limit(100)
  const eligible = document ? rows.filter((row) => row.traveler.documento.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === document) : rows
  const [apertura, cierre] = await Promise.all([obtenerParametroNumerico('CHECKIN_APERTURA_HORAS', 24), obtenerParametroNumerico('CHECKIN_CIERRE_MINUTOS', 60)])
  const ahora = new Date()
  return eligible.map((row) => { const departureDate = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0,5)}`, row.zone); return { id: row.ticket.idTiquete, code: row.purchase.codigoReserva, flight: row.flight.codigoVuelo, origin: row.origin, destination: row.destination, departure: `${row.flight.fechaSalida} ${row.flight.horaSalida.slice(0,5)}`, seat: row.ticket.numeroSilla, className: row.ticket.clase, traveler: `${row.traveler.nombres} ${row.traveler.apellidos}`, checkedIn: Boolean(row.ticket.checkinEn), boardingToken: row.ticket.pdfPasabordo ?? undefined, eligible: !row.ticket.checkinEn && ahora >= new Date(departureDate.getTime() - apertura * 60 * 60_000) && ahora < new Date(departureDate.getTime() - cierre * 60_000) } })
}

export async function obtenerTiquetesCheckin(input: { codigo?: string; documento?: string }) {
  const user = await clienteParaCheckin()
  try { return await consultarTiquetesCheckin({ ...input, userId: user.id }) }
  catch (error) { throw new Error(error instanceof Error ? error.message : 'No fue posible buscar los tiquetes.') }
}

export async function obtenerTiquetesCheckinCliente() {
  const user = await clienteParaCheckin()
  try { return await consultarTiquetesCheckin({ userId: user.id }) }
  catch (error) { console.error('No se pudieron consultar tiquetes para check-in', error); return [] }
}

async function mapaSillasDeCliente(ticketId: number, userId: string) {
  const id = idSchema.parse(ticketId)
  const [row] = await db.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo }).from(tiquete).innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).where(eq(tiquete.idTiquete, id)).limit(1)
  if (!row || row.purchase.clienteId !== userId || row.ticket.estado !== 'ACTIVO' || row.purchase.tipo !== 'COMPRA') throw new Error('No encontramos ese tiquete en tu cuenta.')
  const occupied = await db.select({ seat: tiquete.numeroSilla }).from(tiquete).where(and(eq(tiquete.vueloId, row.flight.idVuelo), eq(tiquete.estado, 'ACTIVO')))
  const minimum = row.ticket.clase === 'PRIMERA' ? 1 : row.flight.capacidadPrimera + 1
  const maximum = row.ticket.clase === 'PRIMERA' ? row.flight.capacidadPrimera : row.flight.capacidadPrimera + row.flight.capacidadEconomica
  return { ticketId: id, current: row.ticket.numeroSilla, confirmed: row.ticket.sillaConfirmada, changes: row.ticket.cambiosSilla, checkedIn: Boolean(row.ticket.checkinEn), flight: row.flight.codigoVuelo, className: row.ticket.clase, seats: Array.from({ length: maximum - minimum + 1 }, (_, index) => { const seat = minimum + index; return { number: seat, status: (seat === row.ticket.numeroSilla ? 'ASIGNADA' : occupied.some(({ seat: value }) => value === seat) ? 'OCUPADA' : 'LIBRE') as 'ASIGNADA' | 'OCUPADA' | 'LIBRE' } }) }
}

export async function obtenerMapaSillas(ticketId: number) {
  const user = await cliente()
  return mapaSillasDeCliente(ticketId, user.id)
}

export async function obtenerAccionesTiquetesReserva(reservaId: number): Promise<AccionTiquete[]> {
  const user = await cliente()
  const id = idSchema.parse(reservaId)
  const origin = alias(ciudad, 'acciones_tiquete_origen')
  const rows = await db.select({ ticket: tiquete, purchase: reservaCompra, flight: vuelo, originZone: origin.zonaHoraria }).from(tiquete)
    .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen))
    .where(and(eq(tiquete.reservaCompraId, id), eq(reservaCompra.clienteId, user.id))).orderBy(asc(tiquete.idTiquete))
  if (!rows.length) throw new Error('No encontramos la compra en tu cuenta.')
  const sameDay = new Date().toISOString().slice(0, 10)
  const cancelable = rows.every((row) => {
    if (row.ticket.estado !== 'ACTIVO' || row.flight.estado !== 'PROGRAMADO' || row.ticket.checkinEn) return false
    const departure = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.originZone)
    return departure.getTime() - Date.now() >= 60 * 60_000
  })
  const reason = rows.some((row) => row.ticket.checkinEn) ? 'La compra ya tiene un check-in realizado.' : rows.some((row) => row.flight.estado === 'CANCELADO') ? 'Resuelve el vuelo cancelado antes de cancelar toda la compra.' : rows.some((row) => row.flight.estado !== 'PROGRAMADO') ? 'La compra ya incluye un vuelo realizado.' : 'La cancelación debe solicitarse al menos 60 minutos antes de la salida.'
  const needsResolution = rows.some((row) => row.ticket.estado === 'ACTIVO' && row.purchase.estado === 'PAGADA' && row.flight.estado === 'CANCELADO')
  return Promise.all(rows.map(async (row) => {
    const depart = convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0,5)}`, row.originZone)
    let checkinEligible = false
    if (row.ticket.estado === 'ACTIVO' && row.purchase.estado === 'PAGADA' && row.flight.estado === 'PROGRAMADO' && !row.ticket.checkinEn) {
      const [apertura, cierre] = await Promise.all([obtenerParametroNumerico('CHECKIN_APERTURA_HORAS', 24), obtenerParametroNumerico('CHECKIN_CIERRE_MINUTOS', 60)])
      checkinEligible = Date.now() >= depart.getTime() - apertura * 60 * 60_000 && Date.now() < depart.getTime() - cierre * 60_000
    }
    const alternatives = needsResolution && row.flight.estado === 'CANCELADO' ? await vuelosAlternativos(row.flight.idVuelo, row.ticket.clase) : []
    const map = row.ticket.estado === 'ACTIVO' && row.purchase.tipo === 'COMPRA' && row.purchase.estado === 'PAGADA' ? await mapaSillasDeCliente(row.ticket.idTiquete, user.id) : null
    return { id: row.ticket.idTiquete, code: row.purchase.codigoReserva, seat: row.ticket.numeroSilla, className: row.ticket.clase, flightState: row.flight.estado, checkedIn: Boolean(row.ticket.checkinEn), changes: row.ticket.cambiosSilla, checkinEligible, canCancel: cancelable, cancellationReason: cancelable ? undefined : reason, needsResolution: needsResolution && row.flight.estado === 'CANCELADO' && row.ticket.estado === 'ACTIVO', refundAmount: Number(row.ticket.valorPagado), map, alternatives }
  }))
}

export async function convertirReservaEnCompra(form: FormData): Promise<{ success:boolean; message:string; reservaId?:number }> {
  try {
    const user=await cliente(); const id=idSchema.safeParse(form.get('reservaId')); if(!id.success)return {success:false,message:'La reserva no es válida.'}
    await liberarReservasVencidas()
    if (form.get('terminos') !== 'on') return { success: false, message: 'Debes aceptar los términos y condiciones antes de pagar la reserva.' }
    const datosNuevos = form.get('metodo') === 'NUEVA_TARJETA' ? tarjetaNuevaSchema.safeParse(Object.fromEntries(form.entries())) : null
    if (form.get('metodo') === 'NUEVA_TARJETA' && (!datosNuevos?.success || !luhn(String(form.get('numeroTarjeta') ?? '')))) return { success:false, message: datosNuevos && !datosNuevos.success ? (datosNuevos.error.issues[0]?.message ?? 'Revisa los datos de la tarjeta.') : 'El número de tarjeta no es válido.' }
    if (datosNuevos?.success) { const [year,month]=datosNuevos.data.vencimiento.split('-').map(Number); const now=new Date(); if(year<now.getFullYear()||(year===now.getFullYear()&&month<now.getMonth()+1))return {success:false,message:'La tarjeta está vencida.'} }
    const payment=form.get('metodo') === 'NUEVA_TARJETA' ? { success:true as const, data:{ metodo:'TARJETA' as const, tarjetaId:undefined } } : pagoSchema.safeParse(Object.fromEntries(form.entries())); if(!payment.success)return {success:false,message:payment.error.issues[0]?.message??'Selecciona el medio de pago.'}
    if (!validarCvvGuardado(form, String(form.get('metodo')))) return { success:false, message:'Ingresa un CVV válido de 3 o 4 dígitos para verificar la tarjeta.' }
    if (payment.data.metodo === 'TARJETA' && payment.data.tarjetaId) {
      const [card] = await db.select({ tipo: tarjeta.tipo }).from(tarjeta).where(and(eq(tarjeta.idTarjeta, payment.data.tarjetaId), eq(tarjeta.userId, user.id))).limit(1)
      if (!card) return { success:false, message:'La tarjeta seleccionada no está disponible.' }
      if (card.tipo === 'DEBITO' && payment.data.cuotas !== 1) return { success:false, message:'Las tarjetas débito deben pagarse en una sola cuota.' }
    }
    if (form.get('metodo') === 'NUEVA_TARJETA' && !/^\d{3,4}$/.test(String(form.get('cvv') ?? ''))) return { success:false, message:'Ingresa un CVV válido de 3 o 4 dígitos.' }
    const result=await db.transaction(async(tx)=>{
      const [r]=await tx.select().from(reservaCompra).where(and(eq(reservaCompra.idReservaCompra,id.data),eq(reservaCompra.clienteId,user.id))).for('update').limit(1)
      if(!r||r.tipo!=='RESERVA'||r.estado!=='VIGENTE'||reservaVencida(r.venceEn))throw new Error('La reserva ya no está vigente.')
      const reservedFlights = await tx.select({ id: tiquete.vueloId }).from(tiquete)
        .where(and(eq(tiquete.reservaCompraId, r.idReservaCompra), eq(tiquete.estado, 'ACTIVO')))
      if (!reservedFlights.length) throw new Error('La reserva no tiene vuelos activos para pagar.')
      await obtenerVuelosBloqueados(tx, [...new Set(reservedFlights.map((ticket) => ticket.id))])
      const pay=await procesarPagoEnTransaccion(tx,user.id,{metodo:payment.data.metodo,tarjetaId:payment.data.tarjetaId,tarjetaExternaValidada:Boolean(datosNuevos?.success),valor:Number(r.valorTotal),referencia:r.codigoReserva})
      await tx.update(reservaCompra).set({tipo:'COMPRA',estado:'PAGADA',venceEn:null,convertidaEn:new Date(),pagoId:pay.pagoId}).where(eq(reservaCompra.idReservaCompra,r.idReservaCompra))
      const confirmationIds = await encolarConfirmacionCompra(tx, {
        reservaId: r.idReservaCompra, codigoReserva: r.codigoReserva, referenciaPago: pay.referencia,
        totalPagado: pay.valor, metodoPago: pay.metodo,
      })
      return { pay, confirmationIds }
    })
    await Promise.all(result.confirmationIds.map((notificationId) => procesarNotificacionInmediata(notificationId)))
    await limpiarEstadoVisitanteSeguro()
    revalidatePath('/mis-reservas'); revalidatePath('/mis-vuelos');return {success:true,reservaId:id.data,message:`Reserva pagada correctamente. Referencia ${result.pay.referencia}.`}
  }catch(error){return {success:false,message:error instanceof Error?error.message:'No fue posible pagar la reserva.'}}
}

export async function prepararPagoReserva(reservaId: number): Promise<{ success: boolean; message?: string }> {
  const user = await cliente()
  const parsed = idSchema.safeParse(reservaId)
  if (!parsed.success) return { success: false, message: 'La reserva seleccionada no es válida.' }
  await liberarReservasVencidas()
  const [reservation] = await db.select().from(reservaCompra)
    .where(and(eq(reservaCompra.idReservaCompra, parsed.data), eq(reservaCompra.clienteId, user.id))).limit(1)
  if (!reservation || reservation.tipo !== 'RESERVA' || reservation.estado !== 'VIGENTE' || reservaVencida(reservation.venceEn)) return { success: false, message: 'La reserva ya no está vigente para pago. Actualiza Mis reservas e inténtalo de nuevo.' }
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('Falta BETTER_AUTH_SECRET para proteger la pasarela de pago.')
  const payload = Buffer.from(JSON.stringify({ reservaId: reservation.idReservaCompra, userId: user.id, exp: Date.now() + 10 * 60_000 })).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  const cookieStore = await cookies()
  cookieStore.set(PASARELA_RESERVA_COOKIE, `${payload}.${signature}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/pasarela-pago', maxAge: 10 * 60 })
  return { success: true }
}
