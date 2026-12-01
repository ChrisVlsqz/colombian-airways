import 'server-only'
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { busquedaRegistrada, sesionVisitante, verification } from '@/lib/db/schema'
import { operacionSchema, type OperacionInput } from '@/lib/reservas/reglas'

const VISITOR_COOKIE = 'sgta_visitante'
const INTENT_COOKIE = 'sgta_intencion_reserva'
const THIRTY_DAYS = 30 * 24 * 60 * 60
const PENDING_RESERVATION_SECONDS = 45 * 60
export type IntencionReserva = { vueloId: number; vueloIds?: number[]; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; promocionId: number | null; accion?: 'RESERVAR' | 'COMPRAR'; reservaPendiente?: OperacionInput }

function cookieOptions(maxAge: number) {
  return { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge }
}

export async function obtenerOCrearSesionVisitante() {
  const store = await cookies()
  const tokenActual = store.get(VISITOR_COOKIE)?.value
  if (tokenActual && /^[a-f0-9]{64}$/.test(tokenActual)) {
    const [existente] = await db.select({ id: sesionVisitante.idSesion }).from(sesionVisitante)
      .where(and(eq(sesionVisitante.token, tokenActual), gt(sesionVisitante.expiresAt, new Date()))).limit(1)
    if (existente) return { id: existente.id, token: tokenActual }
  }
  const token = randomBytes(32).toString('hex')
  const id = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + THIRTY_DAYS * 1000)
  await db.insert(sesionVisitante).values({ idSesion: id, token, expiresAt })
  store.set(VISITOR_COOKIE, token, cookieOptions(THIRTY_DAYS))
  return { id, token }
}

export async function vincularSesionVisitante(userId: string) {
  const store = await cookies()
  const token = store.get(VISITOR_COOKIE)?.value
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return
  const [session] = await db.select({ id: sesionVisitante.idSesion }).from(sesionVisitante).where(eq(sesionVisitante.token, token)).limit(1)
  if (!session) return
  await db.transaction(async (tx) => {
    await tx.update(sesionVisitante).set({ userId, expiresAt: new Date(Date.now() + THIRTY_DAYS * 1000) }).where(eq(sesionVisitante.idSesion, session.id))
    await tx.update(busquedaRegistrada).set({ userId }).where(eq(busquedaRegistrada.idSesion, session.id))
  })
}

function secretoFirma() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('Falta BETTER_AUTH_SECRET para proteger la intención de reserva.')
  return secret
}

function firmar(payload: string) {
  return createHmac('sha256', secretoFirma()).update(payload).digest('base64url')
}

export async function guardarIntencionReserva(intencion: IntencionReserva, visitorSessionId: string) {
  const store = await cookies()
  const payload = Buffer.from(JSON.stringify(intencion)).toString('base64url')
  const signed = `${payload}.${firmar(payload)}`
  const now = new Date()
  const identifier = `sgta:visitor-intent:${visitorSessionId}`
  const [existing] = await db.select({ id: verification.id }).from(verification).where(eq(verification.identifier, identifier)).limit(1)
  if (existing) {
    await db.update(verification).set({ value: signed, expiresAt: new Date(now.getTime() + THIRTY_DAYS * 1000), updatedAt: now }).where(eq(verification.id, existing.id))
  } else {
    await db.insert(verification).values({ id: crypto.randomUUID(), identifier, value: signed, expiresAt: new Date(now.getTime() + THIRTY_DAYS * 1000), createdAt: now, updatedAt: now })
  }
  store.set(INTENT_COOKIE, signed, cookieOptions(THIRTY_DAYS))
}

export async function guardarReservaPendiente(data: OperacionInput) {
  const session = await obtenerOCrearSesionVisitante()
  const now = new Date()
  const identifier = `sgta:visitor-intent:${session.id}`
  const intencion: IntencionReserva = {
    vueloId: data.vueloId,
    vueloIds: data.segmentoIds,
    clase: data.clase === 'PRIMERA' ? 'PRIMERA_CLASE' : 'CLASE_ECONOMICA',
    promocionId: data.promoId ?? null,
    accion: 'RESERVAR',
    reservaPendiente: data,
  }
  const payload = Buffer.from(JSON.stringify(intencion)).toString('base64url')
  const signed = `${payload}.${firmar(payload)}`
  const [existing] = await db.select({ id: verification.id }).from(verification).where(eq(verification.identifier, identifier)).limit(1)
  const expiresAt = new Date(now.getTime() + PENDING_RESERVATION_SECONDS * 1000)
  if (existing) {
    await db.update(verification).set({ value: signed, expiresAt, updatedAt: now }).where(eq(verification.id, existing.id))
  } else {
    await db.insert(verification).values({ id: crypto.randomUUID(), identifier, value: signed, expiresAt, createdAt: now, updatedAt: now })
  }
}

function validarIntencionFirmada(value: string): IntencionReserva | null {
  const [payload, signature, ...extra] = value.split('.')
  if (!payload || !signature || extra.length || !/^[A-Za-z0-9_-]+$/.test(payload)) return null
  try {
    const expected = Buffer.from(firmar(payload))
    const received = Buffer.from(signature)
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as IntencionReserva
    if (!Number.isSafeInteger(data.vueloId) || data.vueloId <= 0 || !['PRIMERA_CLASE', 'CLASE_ECONOMICA'].includes(data.clase) || (data.promocionId !== null && (!Number.isSafeInteger(data.promocionId) || data.promocionId <= 0))) return null
    if (data.accion !== undefined && data.accion !== 'RESERVAR' && data.accion !== 'COMPRAR') return null
    if (data.vueloIds !== undefined && (!Array.isArray(data.vueloIds) || data.vueloIds.length < 1 || data.vueloIds.length > 2 || data.vueloIds[0] !== data.vueloId || new Set(data.vueloIds).size !== data.vueloIds.length || data.vueloIds.some((id) => !Number.isSafeInteger(id) || id <= 0))) return null
    data.accion ??= 'RESERVAR'
    if (data.reservaPendiente !== undefined) {
      const parsed = operacionSchema.safeParse(data.reservaPendiente)
      if (!parsed.success || parsed.data.vueloId !== data.vueloId) return null
      data.reservaPendiente = parsed.data
    }
    return data
  } catch { return null }
}

export async function obtenerIntencionReserva(): Promise<IntencionReserva | null> {
  const store = await cookies()
  const visitorToken = store.get(VISITOR_COOKIE)?.value
  if (visitorToken && /^[a-f0-9]{64}$/.test(visitorToken)) {
    const [session] = await db.select({ id: sesionVisitante.idSesion }).from(sesionVisitante).where(eq(sesionVisitante.token, visitorToken)).limit(1)
    if (session) {
      const [stored] = await db.select({ value: verification.value }).from(verification)
        .where(and(eq(verification.identifier, `sgta:visitor-intent:${session.id}`), gt(verification.expiresAt, new Date()))).limit(1)
      if (stored) {
        const intent = validarIntencionFirmada(stored.value)
        if (intent) return intent
      }
    }
  }
  return validarIntencionFirmada(store.get(INTENT_COOKIE)?.value ?? '')
}

export async function tieneIntencionReserva() {
  return (await obtenerIntencionReserva()) !== null
}

export async function obtenerReservaPendiente(): Promise<OperacionInput | null> {
  const store = await cookies()
  const token = store.get(VISITOR_COOKIE)?.value
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  const [session] = await db.select({ id: sesionVisitante.idSesion }).from(sesionVisitante).where(eq(sesionVisitante.token, token)).limit(1)
  if (!session) return null
  const [stored] = await db.select({ value: verification.value }).from(verification)
    .where(and(eq(verification.identifier, `sgta:visitor-intent:${session.id}`), gt(verification.expiresAt, new Date()))).limit(1)
  if (!stored) return null
  return validarIntencionFirmada(stored.value)?.reservaPendiente ?? null
}

/** Quita la intención ya procesada y las cookies temporales sin borrar el historial de búsquedas vinculado al usuario. */
export async function limpiarEstadoVisitante() {
  const store = await cookies()
  const token = store.get(VISITOR_COOKIE)?.value
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const [session] = await db.select({ id: sesionVisitante.idSesion }).from(sesionVisitante)
      .where(eq(sesionVisitante.token, token)).limit(1)
    if (session) {
      await db.delete(verification).where(eq(verification.identifier, `sgta:visitor-intent:${session.id}`))
    }
  }
  store.delete(INTENT_COOKIE)
  store.delete(VISITOR_COOKIE)
}
