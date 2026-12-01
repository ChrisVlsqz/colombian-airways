import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, asc, eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { alias } from 'drizzle-orm/pg-core'
import { PagoReserva } from '@/components/pago-reserva'
import { PageShell, Panel } from '@/components/page-shell'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { db } from '@/lib/db'
import { cuentaFinanciera, ciudad, pasajero, reservaCompra, tarjeta, tiquete, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { reservaVencida } from '@/lib/reservas/reglas'

export const metadata = { title: 'Pasarela de pago' }
const PASARELA_RESERVA_COOKIE = 'sgta_pasarela_reserva'

function obtenerReservaIdDelToken(token: string | undefined, userId: string): number | null {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret || !token) return null
  const [payload, suppliedSignature, ...extra] = token.split('.')
  if (!payload || !suppliedSignature || extra.length) return null
  const expectedSignature = createHmac('sha256', secret).update(payload).digest()
  let receivedSignature: Buffer
  try { receivedSignature = Buffer.from(suppliedSignature, 'base64url') } catch { return null }
  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(receivedSignature, expectedSignature)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { reservaId?: unknown; userId?: unknown; exp?: unknown }
    if (!Number.isSafeInteger(data.reservaId) || Number(data.reservaId) <= 0 || data.userId !== userId || typeof data.exp !== 'number' || data.exp <= Date.now()) return null
    return Number(data.reservaId)
  } catch { return null }
}

export default async function PasarelaPagoPage() {
  const user = await requerirUsuario(['cliente'])
  const cookieStore = await cookies()
  const id = obtenerReservaIdDelToken(cookieStore.get(PASARELA_RESERVA_COOKIE)?.value, user.id)
  if (!id) redirect('/mis-reservas')

  const [reserva] = await db.select().from(reservaCompra)
    .where(and(eq(reservaCompra.idReservaCompra, id), eq(reservaCompra.clienteId, user.id))).limit(1)
  if (!reserva) redirect('/mis-reservas')

  const origin = alias(ciudad, 'pasarela_reserva_origen')
  const destination = alias(ciudad, 'pasarela_reserva_destino')
  const [tiquetes, tarjetas] = await Promise.all([
    db.select({
      codigo: vuelo.codigoVuelo,
      origen: origin.nombre,
      destino: destination.nombre,
      fechaSalida: vuelo.fechaSalida,
      horaSalida: vuelo.horaSalida,
      tramo: tiquete.tramo,
      clase: tiquete.clase,
      silla: tiquete.numeroSilla,
      nombres: pasajero.nombres,
      apellidos: pasajero.apellidos,
    }).from(tiquete)
      .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
      .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen))
      .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
      .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
      .where(and(eq(tiquete.reservaCompraId, id), eq(tiquete.estado, 'ACTIVO')))
      .orderBy(asc(tiquete.idTiquete)),
    db.select({ id: tarjeta.idTarjeta, franquicia: tarjeta.franquicia, tipo: tarjeta.tipo, ultimosCuatro: tarjeta.ultimosCuatro })
      .from(tarjeta).where(eq(tarjeta.userId, user.id)).orderBy(asc(tarjeta.createdAt)),
  ])

  const vigente = reserva.tipo === 'RESERVA' && reserva.estado === 'VIGENTE' && !reservaVencida(reserva.venceEn) && tiquetes.length > 0
  if (!vigente) {
    const mensaje = reserva.tipo !== 'RESERVA' || reserva.estado !== 'VIGENTE'
      ? 'Esta reserva ya no se encuentra pendiente de pago.'
      : reservaVencida(reserva.venceEn)
        ? 'El plazo de pago venció. La reserva ya no se puede convertir en compra.'
        : 'La reserva no tiene tiquetes activos para pagar.'
    return <PageShell titulo="Pasarela de pago" descripcion={reserva.codigoReserva} ancho="max-w-2xl">
      <PurchaseStepper current={4} />
      <Panel className="space-y-4"><p role="alert">{mensaje}</p><a className="text-sm text-primary underline" href="/mis-reservas">Volver a Mis reservas</a></Panel>
    </PageShell>
  }

  await db.insert(cuentaFinanciera).values({ userId: user.id }).onConflictDoNothing()
  const [cuenta] = await db.select({ saldo: cuentaFinanciera.saldo }).from(cuentaFinanciera)
    .where(eq(cuentaFinanciera.userId, user.id)).limit(1)

  return <PageShell titulo="Pasarela de pago" descripcion="Verifica los tiquetes conservados y elige un medio de pago." ancho="max-w-3xl">
    <PagoReserva
      reservaId={id}
      codigoReserva={reserva.codigoReserva}
      valorTotal={Number(reserva.valorTotal)}
      saldo={Number(cuenta?.saldo ?? 0)}
      tarjetas={tarjetas}
      tiquetes={tiquetes}
    />
  </PageShell>
}
