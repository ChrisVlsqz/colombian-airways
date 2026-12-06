import Link from 'next/link'
import { and, count, desc, eq, ilike, lte, gte } from 'drizzle-orm'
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

export default async function MisVuelosPage({ searchParams }: { searchParams: Promise<{ pagina?: string; codigo?: string; origen?: string; destino?: string; desde?: string; hasta?: string }> }) {
  const user = await requerirUsuario(['cliente'])
  const filters = await searchParams
  const requestedPage = Math.max(1, Number.parseInt(filters.pagina ?? '1', 10) || 1)
  const origin = alias(ciudad, 'mis_vuelos_origen')
  const destination = alias(ciudad, 'mis_vuelos_destino')
  const conditions = [eq(reservaCompra.clienteId, user.id), eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')]
  if (filters.codigo?.trim()) conditions.push(ilike(vuelo.codigoVuelo, `%${filters.codigo.trim().slice(0, 30)}%`))
  if (filters.origen?.trim()) conditions.push(ilike(origin.nombre, `%${filters.origen.trim().slice(0, 80)}%`))
  if (filters.destino?.trim()) conditions.push(ilike(destination.nombre, `%${filters.destino.trim().slice(0, 80)}%`))
  if (filters.desde && /^\d{4}-\d{2}-\d{2}$/.test(filters.desde)) conditions.push(gte(vuelo.fechaSalida, filters.desde))
  if (filters.hasta && /^\d{4}-\d{2}-\d{2}$/.test(filters.hasta)) conditions.push(lte(vuelo.fechaSalida, filters.hasta))
  const criteria = and(...conditions)
  const baseQuery = db.select({ purchaseId: reservaCompra.idReservaCompra, code: reservaCompra.codigoReserva, purchaseTotal: reservaCompra.valorTotal, ticketAmount: tiquete.valorPagado, flight: vuelo.codigoVuelo, origin: origin.nombre, originImage: origin.imagenUrl, destination: destination.nombre, destinationImage: destination.imagenUrl, date: vuelo.fechaSalida, time: vuelo.horaSalida, ticket: tiquete.idTiquete, seat: tiquete.numeroSilla, className: tiquete.clase, passenger: pasajero.nombres, ticketState: tiquete.estado, tramo: tiquete.tramo })
    .from(reservaCompra).innerJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra)).innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId)).innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(criteria)
  const [totalRows] = await db.select({ total: count() }).from(reservaCompra)
    .innerJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra))
    .innerJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .innerJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(criteria)
  const total = Number(totalRows?.total ?? 0)
  const porPagina = 20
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
    <form method="get" className="mb-5 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
      <input name="codigo" defaultValue={filters.codigo} placeholder="Código de vuelo" className="h-10 rounded-md border bg-background px-3" />
      <input name="origen" defaultValue={filters.origen} placeholder="Origen" className="h-10 rounded-md border bg-background px-3" />
      <input name="destino" defaultValue={filters.destino} placeholder="Destino" className="h-10 rounded-md border bg-background px-3" />
      <input name="desde" type="date" defaultValue={filters.desde} aria-label="Desde" className="h-10 rounded-md border bg-background px-3" />
      <input name="hasta" type="date" defaultValue={filters.hasta} aria-label="Hasta" className="h-10 rounded-md border bg-background px-3" />
      <div className="flex gap-2 sm:col-span-2 lg:col-span-5"><button className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">Filtrar vuelos</button><Link className="rounded-md border px-4 py-2 text-sm" href="/mis-vuelos">Limpiar</Link></div>
    </form>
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
      <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-3">
        <p><span className="text-muted-foreground">Código de reserva para el check-in:</span> <strong className="break-all">{r.code}</strong></p>
        <p><span className="text-muted-foreground">Valor pagado por este tiquete:</span> <strong>COP {Number(r.ticketAmount).toLocaleString('es-CO')}</strong></p>
        <p><span className="text-muted-foreground">Total pagado por la compra:</span> <strong>COP {Number(r.purchaseTotal).toLocaleString('es-CO')}</strong></p>
      </div>
      <p className="text-xs text-slate-400">Código de vuelo: {r.flight}</p>
      <p className="text-xs text-muted-foreground">{r.ticketState === 'ACTIVO' ? 'Tiquete confirmado' : r.ticketState}</p>
      {operations.get(r.purchaseId)?.find((item) => item.id === r.ticket) && <OperacionesTiquete item={operations.get(r.purchaseId)!.find((item) => item.id === r.ticket)!}/>}
      {firstTicketByPurchase.get(r.purchaseId) === r.ticket && <AccionesCompra id={r.purchaseId} canCancel={operations.get(r.purchaseId)?.every((item) => item.canCancel) ?? false} reason={operations.get(r.purchaseId)?.find((item) => !item.canCancel)?.cancellationReason}/>}
    </Panel>) : <Panel><p>Aún no tienes vuelos pagados.</p></Panel>}</div>
    {total > porPagina && <nav aria-label="Paginación de mis vuelos" className="mt-5 flex items-center justify-between text-sm">
      {pagina > 1 ? <Link className="text-primary underline" href={paginaHref(filters, pagina - 1)}>Anterior</Link> : <span/>}
      <span>{total} vuelo(s) · página {pagina} de {totalPaginas}</span>
      {pagina < totalPaginas ? <Link className="text-primary underline" href={paginaHref(filters, pagina + 1)}>Siguiente</Link> : <span/>}
    </nav>}
  </PageShell>
}

function paginaHref(filters: { codigo?: string; origen?: string; destino?: string; desde?: string; hasta?: string }, pagina: number) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value)
  params.set('pagina', String(pagina))
  return `/mis-vuelos?${params.toString()}`
}
