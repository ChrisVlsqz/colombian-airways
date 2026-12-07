import { and, asc, eq, gte, gt, sql } from 'drizzle-orm'
import { notFound, redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { OperacionForm } from '@/components/operacion-form'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { AlertaFormulario } from '@/components/form-field'
import { db } from '@/lib/db'
import { ciudad, noticia, perfil, promocion, rutaAerea, vuelo } from '@/lib/db/schema'
import { obtenerUsuarioActual } from '@/lib/session'
import { obtenerIntencionReserva, obtenerReservaPendiente } from '@/lib/visitor-session'
import { ANTICIPACION_MINIMA_COMPRA_MS, convertirHoraLocalAInstante, cumpleAnticipacionMinima } from '@/lib/vuelos'
import { alias } from 'drizzle-orm/pg-core'
import { calcularPrecioPromocional } from '@/lib/promociones'
import { claveBorradorReserva } from '@/lib/reservas/borrador-cliente'

type GeneroViajero = 'FEMENINO' | 'MASCULINO' | 'OTRO'

export async function OperacionPage({ vueloId, error }: { vueloId: string; error?: string }) {
  const user = await obtenerUsuarioActual()
  if (user && user.rol !== 'cliente') redirect('/acceso-denegado')
  const id = Number(vueloId)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  const intent = await obtenerIntencionReserva()
  const selectedFlightIds = intent?.vueloId === id ? intent.vueloIds ?? [id] : [id]

  const destino = await import('drizzle-orm/pg-core').then(({ alias }) => alias(ciudad, 'operacion_destino'))
  const [row] = await db.select({
    flight: vuelo,
    origin: ciudad.nombre,
    destination: destino.nombre,
    originId: ciudad.idCiudad,
    destinationId: destino.idCiudad,
    zone: ciudad.zonaHoraria,
    destinationZone: destino.zonaHoraria,
  }).from(vuelo)
    .innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO')))
    .limit(1)

  if (!row) notFound()
  try {
    if (!cumpleAnticipacionMinima(convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zone))) notFound()
  } catch {
    notFound()
  }

  let finalDestinationId = row.destinationId
  let routeLabel = `${row.flight.codigoVuelo} · ${row.origin} → ${row.destination}`
  let baseEconomy = Number(row.flight.costoEconomica)
  let baseFirst = Number(row.flight.costoPrimera)
  let finalZone = row.destinationZone
  let finalDestination = row.destination
  let finalArrivalDate = row.flight.fechaLlegada
  let finalArrivalTime = row.flight.horaLlegada
  let itineraryDuration = row.flight.duracionMinutos
  if (selectedFlightIds.length > 1) {
    const lastDestination = alias(ciudad, 'operacion_ultimo_destino')
    const [last] = await db.select({ flight: vuelo, destination: lastDestination.nombre, destinationId: lastDestination.idCiudad, zone: lastDestination.zonaHoraria }).from(vuelo)
      .innerJoin(lastDestination, eq(lastDestination.idCiudad, vuelo.idCiudadDestino))
      .where(and(eq(vuelo.idVuelo, selectedFlightIds.at(-1)!), eq(vuelo.estado, 'PROGRAMADO'))).limit(1)
    if (!last) notFound()
    finalDestinationId = last.destinationId
    finalZone = last.zone
    finalDestination = last.destination
    finalArrivalDate = last.flight.fechaLlegada
    finalArrivalTime = last.flight.horaLlegada
    itineraryDuration += last.flight.duracionMinutos
    routeLabel = `${row.origin} → ${row.destination} → ${last.destination}`
    baseEconomy += Number(last.flight.costoEconomica)
    baseFirst += Number(last.flight.costoPrimera)
  }

  const llegadaInstante = convertirHoraLocalAInstante(`${finalArrivalDate}T${finalArrivalTime.slice(0, 5)}`, finalZone)
  const salidaMinimaRegreso = new Date(llegadaInstante.getTime() + 12 * 60 * 60_000)
  const minRegresoParts = new Intl.DateTimeFormat('en-CA', { timeZone: finalZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(salidaMinimaRegreso)
  const minimumReturnDate = `${minRegresoParts.find((part) => part.type === 'year')?.value}-${minRegresoParts.find((part) => part.type === 'month')?.value}-${minRegresoParts.find((part) => part.type === 'day')?.value}`


  const [perfilCliente, returnOptions] = await Promise.all([
    user ? db.select({
      documento: perfil.numeroDocumento,
      nombres: perfil.nombres,
      apellidos: perfil.apellidos,
      fechaNacimiento: perfil.fechaNacimiento,
      genero: perfil.genero,
    }).from(perfil).where(eq(perfil.userId, user.id)).limit(1) : Promise.resolve([]),
    db.select({ id: vuelo.idVuelo, code: vuelo.codigoVuelo, departure: vuelo.fechaSalida, time: vuelo.horaSalida }).from(vuelo)
      .innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
      .where(and(eq(vuelo.idCiudadOrigen, finalDestinationId), eq(vuelo.idCiudadDestino, row.originId), eq(vuelo.estado, 'PROGRAMADO'), gt(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`, new Date(Date.now() + ANTICIPACION_MINIMA_COMPRA_MS)), gte(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`, salidaMinimaRegreso)))
      .orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)).limit(100),
  ])

  const profile = perfilCliente[0]
  const genero: GeneroViajero = profile?.genero === 'Femenino' ? 'FEMENINO'
    : profile?.genero === 'Masculino' ? 'MASCULINO'
      : 'OTRO'
  const datosCliente = {
    documento: profile?.documento ?? '',
    nombres: profile?.nombres ?? '',
    apellidos: profile?.apellidos ?? '',
    fechaNacimiento: profile?.fechaNacimiento ?? '',
    genero,
    correo: user?.email ?? '',
    // El perfil no guarda teléfono ni datos del contacto de emergencia.
    telefono: '',
    nombreContacto: '',
    telefonoContacto: '',
  }

  const pendingReservation = await obtenerReservaPendiente()
  const promoId = intent?.vueloId === id ? intent.promocionId ?? undefined : undefined
  const claseInicial = intent?.vueloId === id && intent.clase === 'PRIMERA_CLASE' ? 'PRIMERA' : 'ECONOMICA'
  let price = baseEconomy
  if (promoId) {
    const [promoRow] = await db.select({ promo: promocion, title: noticia.titulo }).from(promocion)
      .innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(
        eq(promocion.idPromocion, promoId),
        eq(promocion.idVuelo, id),
        eq(promocion.activa, true),
        eq(noticia.activa, true),
        gt(promocion.fechaExpiracion, new Date()),
        gt(promocion.cuposDisponibles, 0),
      )).limit(1)
    if (!promoRow) redirect('/vuelos')
    price = calcularPrecioPromocional(claseInicial === 'PRIMERA' ? baseFirst : baseEconomy, Number(promoRow.promo.valorPromocional), promoRow.title)
  }

  return (
    <PageShell titulo="Reservar tiquetes" descripcion="Completa la información obligatoria de cada viajero." ancho="max-w-4xl">
      <PurchaseStepper current={2} />
      <Panel className="space-y-5">
        {error && <AlertaFormulario tipo="error">{error}</AlertaFormulario>}
        <div>
          <p className="font-semibold">{row.flight.codigoVuelo} · {row.origin} → {row.destination}</p>
          <p className="text-sm text-muted-foreground">Tarifa base económica del itinerario: COP {price.toLocaleString('es-CO')}{promoId ? ' · promoción aplicada' : ''}</p>
        </div>
        <OperacionForm
          key={claveBorradorReserva(user?.id)}
          vueloId={id}
          promoId={promoId}
          claseInicial={claseInicial}
          vuelo={routeLabel}
          vueloIds={selectedFlightIds}
          returnRoute={{ originId: finalDestinationId, destinationId: row.originId, minimumDate: minimumReturnDate, maximumDate: (() => { const date = new Date(`${row.flight.fechaSalida}T00:00:00Z`); date.setUTCFullYear(date.getUTCFullYear() + 1); return date.toISOString().slice(0, 10) })(), vueloIdIda: selectedFlightIds.at(-1) ?? id, vueloIdsIda: selectedFlightIds, initialOptions: returnOptions.map((option) => ({ id: option.id, codigo: option.code, fechaSalida: option.departure, horaSalida: option.time })) }}
          outboundFlight={{ codigo: selectedFlightIds.length > 1 ? `${row.flight.codigoVuelo} + ${selectedFlightIds.length - 1} tramo${selectedFlightIds.length > 2 ? 's' : ''}` : row.flight.codigoVuelo, origen: row.origin, destino: finalDestination, fechaSalida: row.flight.fechaSalida, horaSalida: row.flight.horaSalida, fechaLlegada: finalArrivalDate, horaLlegada: finalArrivalTime, duracion: itineraryDuration, escalas: selectedFlightIds.length - 1, precio: price, precioEconomica: promoId && claseInicial === 'ECONOMICA' ? price : baseEconomy, precioPrimera: promoId && claseInicial === 'PRIMERA' ? price : baseFirst, clase: claseInicial, zonaOrigen: row.zone, zonaDestino: finalZone }}
          datosCliente={datosCliente}
          borradorKey={claveBorradorReserva(user?.id)}
          operacionInicial={pendingReservation?.vueloId === id ? pendingReservation : undefined}
          puedeAutocompletar={Boolean(user)}
        />
      </Panel>
    </PageShell>
  )
}
