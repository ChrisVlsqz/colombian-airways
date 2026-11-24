import { and, asc, eq, gt } from 'drizzle-orm'
import { notFound, redirect } from 'next/navigation'
import { PageShell, Panel } from '@/components/page-shell'
import { OperacionForm } from '@/components/operacion-form'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { db } from '@/lib/db'
import { ciudad, noticia, perfil, promocion, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { obtenerIntencionReserva } from '@/lib/visitor-session'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'

type GeneroViajero = 'FEMENINO' | 'MASCULINO' | 'OTRO'

export async function OperacionPage({ vueloId, accion }: { vueloId: string; accion: 'RESERVAR' | 'COMPRAR' }) {
  const user = await requerirUsuario(['cliente'])
  const id = Number(vueloId)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const destino = await import('drizzle-orm/pg-core').then(({ alias }) => alias(ciudad, 'operacion_destino'))
  const [row] = await db.select({
    flight: vuelo,
    origin: ciudad.nombre,
    destination: destino.nombre,
    originId: ciudad.idCiudad,
    destinationId: destino.idCiudad,
    zone: ciudad.zonaHoraria,
  }).from(vuelo)
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO')))
    .limit(1)

  if (!row) notFound()
  try {
    if (convertirHoraLocalAInstante(`${row.flight.fechaSalida}T${row.flight.horaSalida.slice(0, 5)}`, row.zone) <= new Date()) notFound()
  } catch {
    notFound()
  }

  const [perfilCliente, returnOptions] = await Promise.all([
    db.select({
      documento: perfil.numeroDocumento,
      nombres: perfil.nombres,
      apellidos: perfil.apellidos,
      fechaNacimiento: perfil.fechaNacimiento,
      genero: perfil.genero,
    }).from(perfil).where(eq(perfil.userId, user.id)).limit(1),
    db.select({ id: vuelo.idVuelo, code: vuelo.codigoVuelo, departure: vuelo.fechaSalida }).from(vuelo)
      .where(and(eq(vuelo.idCiudadOrigen, row.destinationId), eq(vuelo.idCiudadDestino, row.originId), eq(vuelo.estado, 'PROGRAMADO')))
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
    correo: user.email,
    // El perfil no guarda teléfono ni datos del contacto de emergencia.
    telefono: '',
    nombreContacto: '',
    telefonoContacto: '',
  }

  const intent = await obtenerIntencionReserva()
  const promoId = intent?.vueloId === id ? intent.promocionId ?? undefined : undefined
  const claseInicial = intent?.vueloId === id && intent.clase === 'PRIMERA_CLASE' ? 'PRIMERA' : 'ECONOMICA'
  let price = Number(row.flight.costoEconomica)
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
    <PageShell titulo={accion === 'RESERVAR' ? 'Reservar tiquetes' : 'Comprar tiquetes'} descripcion="Completa la información obligatoria de cada viajero." ancho="max-w-4xl">
      <PurchaseStepper current={2} />
      <Panel className="space-y-5">
        <div>
          <p className="font-semibold">{row.flight.codigoVuelo} · {row.origin} → {row.destination}</p>
          <p className="text-sm text-muted-foreground">Tarifa base económica: COP {price.toLocaleString('es-CO')}{promoId ? ' · promoción aplicada' : ''}</p>
        </div>
        <OperacionForm
          vueloId={id}
          promoId={promoId}
          claseInicial={claseInicial}
          accion={accion}
          vuelo={`${row.flight.codigoVuelo} · ${row.origin} → ${row.destination}`}
          returnOptions={returnOptions.map((option) => ({ id: option.id, label: `${option.code} · ${option.departure}` }))}
          datosCliente={datosCliente}
        />
      </Panel>
    </PageShell>
  )
}
