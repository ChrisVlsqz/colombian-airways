import { and, asc, eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { alias } from 'drizzle-orm/pg-core'
import { PagoReserva } from '@/components/pago-reserva'
import { PageShell, Panel } from '@/components/page-shell'
import { db } from '@/lib/db'
import { cuentaFinanciera, ciudad, pasajero, reservaCompra, tarjeta, tiquete, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { reservaVencida } from '@/lib/reservas/reglas'

export const metadata = { title: 'Pagar reserva' }

export default async function PagarReservaPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requerirUsuario(['cliente'])
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const [reserva] = await db.select().from(reservaCompra)
    .where(and(eq(reservaCompra.idReservaCompra, id), eq(reservaCompra.clienteId, user.id))).limit(1)
  if (!reserva) notFound()

  const origin = alias(ciudad, 'pago_reserva_origen')
  const destination = alias(ciudad, 'pago_reserva_destino')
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
    return <PageShell titulo="Pagar reserva" descripcion={reserva.codigoReserva} ancho="max-w-2xl">
      <Panel className="space-y-4"><p role="alert">{mensaje}</p><a className="text-sm text-primary underline" href="/mis-compras-y-reservas">Volver a mis compras y reservas</a></Panel>
    </PageShell>
  }

  await db.insert(cuentaFinanciera).values({ userId: user.id }).onConflictDoNothing()
  const [cuenta] = await db.select({ saldo: cuentaFinanciera.saldo }).from(cuentaFinanciera)
    .where(eq(cuentaFinanciera.userId, user.id)).limit(1)

  return <PageShell titulo="Confirmar pago de reserva" descripcion="Verifica los tiquetes conservados y elige un medio de pago." ancho="max-w-3xl">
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
