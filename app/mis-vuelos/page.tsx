import Link from 'next/link'
import { and, count, desc, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { PageShell, Panel } from '@/components/page-shell'
import { FormattedFlightDateTime } from '@/components/formatted-flight-time'
import { OperacionesTiquete } from '@/components/operaciones-tiquete'
import { AccionesCompra } from '@/components/acciones-compra'
import { db } from '@/lib/db'
import { ciudad, pasajero, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { obtenerAccionesTiquetesReserva } from '@/app/actions/reservas'

export const metadata = { title: 'Mis vuelos' }

export default async function MisVuelosPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const user = await requerirUsuario(['cliente'])
  const filters = await searchParams
  const requestedPage = Math.max(1, Number.parseInt(filters.pagina ?? '1', 10) || 1)
  const origin = alias(ciudad, 'mis_vuelos_origen')
  const destination = alias(ciudad, 'mis_vuelos_destino')
  const criteria = and(eq(reservaCompra.clienteId, user.id), eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA'))
  const baseQuery = db.select({ purchaseId: reservaCompra.idReservaCompra, code: reservaCompra.codigoReserva, flight: vuelo.codigoVuelo, origin: origin.nombre, originImage: origin.imagenUrl, destination: destination.nombre, destinationImage: destination.imagenUrl, date: vuelo.fechaSalida, time: vuelo.horaSalida, ticket: tiquete.idTiquete, seat: tiquete.numeroSilla, className: tiquete.clase, passenger: pasajero.nombres, ticketState: tiquete.estado, tramo: tiquete.tramo })
    .from(reservaCompra).innerJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId)).innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(criteria)
  const [totalRows] = await db.select({ total: count() }).from(reservaCompra)
    .innerJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra))
    .where(criteria)
  const total = Number(totalRows?.total ?? 0)
  const porPagina = 50
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const pagina = Math.min(requestedPage, totalPaginas)
  const rows = await baseQuery.orderBy(desc(vuelo.fechaSalida), desc(vuelo.horaSalida), desc(tiquete.idTiquete))
    .limit(porPagina).offset((pagina - 1) * porPagina)
  const purchaseIds = [...new Set(rows.map((row) => row.purchaseId))]
  const operations = new Map<number, Awaited<ReturnType<typeof obtenerAccionesTiquetesReserva>>>()
  const purchaseOperations = await Promise.all(purchaseIds.map(async (id) => [id, await obtenerAccionesTiquetesReserva(id)] as const))
  for (const [id, actions] of purchaseOperations) operations.set(id, actions)
  const firstTicketByPurchase = new Map<number, number>()
  for (const row of rows) if (!firstTicketByPurchase.has(row.purchaseId)) firstTicketByPurchase.set(row.purchaseId, row.ticket)
  return <PageShell titulo="Mis vuelos" descripcion="Vuelos confirmados y pagados, próximos o ya realizados." ancho="max-w-4xl">
    <div className="space-y-4">{rows.length ? rows.map((r) => <Panel key={r.ticket} className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-center gap-1"><div className="size-14 overflow-hidden rounded-full border bg-muted">{r.originImage ? <img src={r.originImage} alt={`Origen: ${r.origin}`} className="size-full object-cover"/> : <span className="grid size-full place-items-center text-sm font-semibold text-muted-foreground">{r.origin.slice(0,1)}</span>}</div><span className="max-w-28 truncate text-xs text-muted-foreground">{r.origin}</span></div>
            <span aria-hidden="true" className="px-1 text-lg text-muted-foreground">→</span>
            <div className="flex flex-col items-center gap-1"><div className="size-14 overflow-hidden rounded-full border bg-muted">{r.destinationImage ? <img src={r.destinationImage} alt={`Destino: ${r.destination}`} className="size-full object-cover"/> : <span className="grid size-full place-items-center text-sm font-semibold text-muted-foreground">{r.destination.slice(0,1)}</span>}</div><span className="max-w-28 truncate text-xs text-muted-foreground">{r.destination}</span></div>
          </div>
          <div><h2 className="font-semibold">{r.origin} → {r.destination}</h2><p className="text-xs text-muted-foreground">{r.tramo === 'REGRESO' ? 'Regreso' : 'Ida'} · Vuelo {r.flight}</p></div>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">Pagado</span>
      </div>
      <p className="text-sm">Salida: <FormattedFlightDateTime date={r.date} time={r.time}/></p>
      <p className="text-sm text-muted-foreground">{r.passenger} · {r.className === 'PRIMERA' ? 'Primera clase' : 'Económica'} · silla {r.seat}</p>
      <p className="text-xs text-slate-400">Código de vuelo: {r.flight}</p>
      <p className="text-xs text-muted-foreground">{r.ticketState === 'ACTIVO' ? 'Tiquete confirmado' : r.ticketState}</p>
      {operations.get(r.purchaseId)?.find((item) => item.id === r.ticket) && <OperacionesTiquete item={operations.get(r.purchaseId)!.find((item) => item.id === r.ticket)!}/>}
      {firstTicketByPurchase.get(r.purchaseId) === r.ticket && <AccionesCompra id={r.purchaseId} canCancel={operations.get(r.purchaseId)?.every((item) => item.canCancel) ?? false} reason={operations.get(r.purchaseId)?.find((item) => !item.canCancel)?.cancellationReason}/>}
    </Panel>) : <Panel><p>Aún no tienes vuelos pagados.</p></Panel>}</div>
    {total > porPagina && <nav aria-label="Paginación de mis vuelos" className="mt-5 flex items-center justify-between text-sm">
      {pagina > 1 ? <Link className="text-primary underline" href={`/mis-vuelos?pagina=${pagina - 1}`}>Anteriores</Link> : <span/>}
      <span>{total} vuelo(s) · página {pagina} de {totalPaginas}</span>
      {pagina < totalPaginas ? <Link className="text-primary underline" href={`/mis-vuelos?pagina=${pagina + 1}`}>Siguientes</Link> : <span/>}
    </nav>}
  </PageShell>
}
