import { and, asc, eq, gt, sql } from 'drizzle-orm'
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
  if (selectedFlightIds.length > 1) {
    const lastDestination = alias(ciudad, 'operacion_ultimo_destino')
    const [last] = await db.select({ flight: vuelo, destination: lastDestination.nombre, destinationId: lastDestination.idCiudad }).from(vuelo)
      .innerJoin(lastDestination, eq(lastDestination.idCiudad, vuelo.idCiudadDestino))
      .where(and(eq(vuelo.idVuelo, selectedFlightIds.at(-1)!), eq(vuelo.estado, 'PROGRAMADO'))).limit(1)
    if (!last) notFound()
    finalDestinationId = last.destinationId
    routeLabel = `${row.origin} → ${row.destination} → ${last.destination}`
    baseEconomy += Number(last.flight.costoEconomica)
  }

  const [perfilCliente, returnOptions] = await Promise.all([
    user ? db.select({
      documento: perfil.numeroDocumento,
      nombres: perfil.nombres,
      apellidos: perfil.apellidos,
      fechaNacimiento: perfil.fechaNacimiento,
      genero: perfil.genero,
    }).from(perfil).where(eq(perfil.userId, user.id)).limit(1) : Promise.resolve([]),
    db.select({ id: vuelo.idVuelo, code: vuelo.codigoVuelo, departure: vuelo.fechaSalida }).from(vuelo)
      .innerJoin(rutaAerea, and(eq(rutaAerea.idRuta, vuelo.rutaId), eq(rutaAerea.activa, true)))
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
      .where(and(eq(vuelo.idCiudadOrigen, finalDestinationId), eq(vuelo.idCiudadDestino, row.originId), eq(vuelo.estado, 'PROGRAMADO'), gt(sql<Date>`(${vuelo.fechaSalida} + ${vuelo.horaSalida}) AT TIME ZONE ${ciudad.zonaHoraria}`, new Date(Date.now() + ANTICIPACION_MINIMA_COMPRA_MS))))
      .orderBy(asc(vuelo.fechaSalida)).limit(100),
  ])

  const profile = perfilCliente[0]
  const genero = profile?.genero && ['FEMENINO', 'MASCULINO', 'OTRO'].includes(profile.genero)
    ? profile.genero as GeneroViajero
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
    price = Number(promoRow.promo.valorPromocional)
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
          vueloId={id}
          promoId={promoId}
          claseInicial={claseInicial}
          vuelo={routeLabel}
          vueloIds={selectedFlightIds}
          returnOptions={returnOptions.map((option) => ({ id: option.id, label: `${option.code} · ${option.departure}` }))}
          datosCliente={datosCliente}
          operacionInicial={pendingReservation?.vueloId === id ? pendingReservation : undefined}
          puedeAutocompletar={Boolean(user)}
        />
      </Panel>
    </PageShell>
  )
}
