import { and, asc, count, desc, eq, gte, ilike, lte } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { PageShell, Panel } from '@/components/page-shell'
import { ReservaActions } from '@/components/reserva-actions'
import { db } from '@/lib/db'
import { ciudad, pasajero, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { reservaVencida } from '@/lib/reservas/reglas'
import { liberarReservasVencidas } from '@/lib/reservas/planificador'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { BorradorReservaLink } from '@/components/borrador-reserva-link'
import Link from 'next/link'

export const metadata = { title: 'Mis reservas' }

export default async function MisReservasPage({ searchParams }: { searchParams: Promise<{ estado?: string; desde?: string; hasta?: string; vuelo?: string; pagina?: string }> }) {
  const user = await requerirUsuario(['cliente'])
  await liberarReservasVencidas()
  const filtros = await searchParams
  const origin = alias(ciudad, 'mis_compras_origen')
  const destination = alias(ciudad, 'mis_compras_destino')
  const dateValid = (s?: string) => Boolean(s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)))
  const flightFilter = (filtros.vuelo ?? '').trim().slice(0, 30)
  const conditions = [eq(reservaCompra.clienteId, user.id), eq(reservaCompra.tipo, 'RESERVA')]
  if (dateValid(filtros.desde)) conditions.push(gte(reservaCompra.createdAt, new Date(`${filtros.desde}T00:00:00`)))
  if (dateValid(filtros.hasta)) conditions.push(lte(reservaCompra.createdAt, new Date(`${filtros.hasta}T23:59:59.999`)))
  if (flightFilter) conditions.push(ilike(vuelo.codigoVuelo, `%${flightFilter}%`))
  const [totalRows] = await db.select({ total: count() }).from(reservaCompra)
    .leftJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra))
    .leftJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId))
    .leftJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen))
    .leftJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(...conditions))
  const total = Number(totalRows?.total ?? 0)
  const porPagina = 20
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const paginaSolicitada = Math.max(1, Number.parseInt(filtros.pagina ?? '1', 10) || 1)
  const pagina = Math.min(paginaSolicitada, totalPaginas)
  const rows = await db.select({ purchase: reservaCompra, ticket: tiquete, flight: vuelo, passenger: pasajero, origin: origin.nombre, originImage: origin.imagenUrl, destination: destination.nombre, destinationImage: destination.imagenUrl })
    .from(reservaCompra).leftJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra)).leftJoin(vuelo, eq(vuelo.idVuelo, tiquete.vueloId)).leftJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
    .leftJoin(origin, eq(origin.idCiudad, vuelo.idCiudadOrigen)).leftJoin(destination, eq(destination.idCiudad, vuelo.idCiudadDestino))
    .where(and(...conditions)).orderBy(desc(reservaCompra.createdAt), asc(tiquete.idTiquete)).limit(porPagina).offset((pagina - 1) * porPagina)
  const groups = new Map<number, { purchase: typeof rows[number]['purchase']; tickets: { id: number; flightId: number; flight: string; origin: string; originImage: string | null; destination: string; destinationImage: string | null; date: string; time: string; passenger: string; seat: number; className: string; ticketState: string; ticketAmount: string; checkinEn: Date | null }[] }>()
  for (const row of rows) {
    const group = groups.get(row.purchase.idReservaCompra) ?? { purchase: row.purchase, tickets: [] }
    if (row.ticket && row.flight && row.passenger) group.tickets.push({ id: row.ticket.idTiquete, flightId: row.flight.idVuelo, flight: row.flight.codigoVuelo, origin: row.origin ?? '', originImage: row.originImage, destination: row.destination ?? '', destinationImage: row.destinationImage, date: row.flight.fechaSalida, time: row.flight.horaSalida, passenger: `${row.passenger.nombres} ${row.passenger.apellidos}`, seat: row.ticket.numeroSilla, className: row.ticket.clase, ticketState: row.ticket.estado, ticketAmount: String(row.ticket.valorPagado), checkinEn: row.ticket.checkinEn })
    groups.set(row.purchase.idReservaCompra, group)
  }
  const wantedStatus = filtros.estado?.toUpperCase()
  const validStatus: string = ['TODOS','VIGENTES','CANCELADAS','VENCIDAS'].includes(wantedStatus ?? '') ? wantedStatus! : 'TODOS'
  const items = [...groups.values()].filter(({ purchase }) => {
    const status = purchase.tipo === 'RESERVA' && purchase.estado === 'VIGENTE' && reservaVencida(purchase.venceEn) ? 'VENCIDA' : purchase.estado
    if (validStatus === 'VIGENTES' && !(purchase.tipo === 'RESERVA' && status === 'VIGENTE')) return false
    if (validStatus === 'CANCELADAS' && status !== 'CANCELADA') return false
    if (validStatus === 'VENCIDAS' && status !== 'VENCIDA') return false
    return true
  })
  return <PageShell titulo="Mis reservas" descripcion="Consulta tus reservas, paga las que siguen vigentes o revisa su estado." ancho="max-w-5xl">
    <PurchaseStepper current={3} />
    <BorradorReservaLink userId={user.id} />
    <form method="get" className="mb-5 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="flex flex-col gap-1 text-sm">Estado<select name="estado" defaultValue={validStatus} className="h-10 rounded-md border bg-background px-3"><option value="TODOS">Todos</option><option value="VIGENTES">Vigentes</option><option value="CANCELADAS">Canceladas</option><option value="VENCIDAS">Vencidas</option></select></label>
      <label className="flex flex-col gap-1 text-sm">Desde<input type="date" name="desde" defaultValue={dateValid(filtros.desde) ? filtros.desde : ''} className="h-10 rounded-md border bg-background px-3"/></label>
      <label className="flex flex-col gap-1 text-sm">Hasta<input type="date" name="hasta" defaultValue={dateValid(filtros.hasta) ? filtros.hasta : ''} className="h-10 rounded-md border bg-background px-3"/></label>
      <label className="flex flex-col gap-1 text-sm lg:col-span-2">Código de vuelo<input name="vuelo" maxLength={30} defaultValue={filtros.vuelo ?? ''} placeholder="SGTA-000123" className="h-10 rounded-md border bg-background px-3"/></label>
      <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground sm:col-span-2 lg:col-span-5">Filtrar historial</button>
    </form>
      <div className="space-y-4">
        {items.map(({ purchase, tickets }) => {
          const status = purchase.tipo === 'RESERVA' && purchase.estado === 'VIGENTE' && reservaVencida(purchase.venceEn) ? 'VENCIDA' : purchase.estado
          return <Panel key={purchase.idReservaCompra} className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{purchase.tipo === 'RESERVA' ? 'Reserva' : 'Compra'}{purchase.tipo === 'COMPRA' ? ` · ${purchase.codigoReserva}` : ''}</h2><p className="text-xs text-muted-foreground">{new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(purchase.createdAt)} · {status === 'VIGENTE' ? 'Total a pagar' : purchase.tipo === 'RESERVA' ? 'Total de la reserva' : 'Total de la compra'}: COP {Number(purchase.valorTotal).toLocaleString('es-CO')}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{status === 'PAGADA' ? 'Pagada' : status === 'VIGENTE' ? 'Vigente' : status === 'VENCIDA' ? 'Vencida' : status === 'CANCELADA' ? 'Cancelada' : status}</span></div>
            {tickets.length ? <ul className="space-y-3">{tickets.map((ticket) => {
              return <li key={ticket.id} className="space-y-2 rounded-lg bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex flex-col items-center gap-1"><div className="size-12 overflow-hidden rounded-full border bg-muted">{ticket.originImage ? <img src={ticket.originImage} alt={`Origen: ${ticket.origin}`} className="size-full object-cover"/> : <span className="grid size-full place-items-center text-sm font-semibold text-muted-foreground">{ticket.origin.slice(0, 1)}</span>}</div><span className="max-w-24 truncate text-xs text-muted-foreground">{ticket.origin}</span></div>
                  <span aria-hidden="true" className="px-1 text-lg text-muted-foreground">→</span>
                  <div className="flex flex-col items-center gap-1"><div className="size-12 overflow-hidden rounded-full border bg-muted">{ticket.destinationImage ? <img src={ticket.destinationImage} alt={`Destino: ${ticket.destination}`} className="size-full object-cover"/> : <span className="grid size-full place-items-center text-sm font-semibold text-muted-foreground">{ticket.destination.slice(0, 1)}</span>}</div><span className="max-w-24 truncate text-xs text-muted-foreground">{ticket.destination}</span></div>
                </div>
                <div><p className="font-medium">{ticket.origin} → {ticket.destination}</p><p className="text-xs text-muted-foreground">{ticket.date} {ticket.time.slice(0,5)} · Vuelo {ticket.flight}</p></div>
              </div>
              <p className="text-sm">{ticket.passenger} · {ticket.className === 'PRIMERA' ? 'Primera clase' : 'Económica'} · silla {ticket.seat} · tiquete {ticket.ticketState === 'REUBICADO' ? 'reubicado' : ticket.ticketState === 'REINTEGRADO' ? 'reintegrado' : ticket.ticketState.toLowerCase()}</p>
                {purchase.tipo === 'RESERVA' && <p className="text-xs text-muted-foreground">Valor reservado por este tiquete: COP {Number(ticket.ticketAmount).toLocaleString('es-CO')}</p>}
                {purchase.tipo === 'RESERVA' && purchase.estado === 'VIGENTE' && <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">Vence: {purchase.venceEn ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(purchase.venceEn) : '—'}</span></div>}
              </li>
            })}</ul> : <p className="text-sm text-muted-foreground">No quedan tiquetes activos asociados a este registro.</p>}
            {purchase.tipo === 'RESERVA' && status === 'VIGENTE' && <ReservaActions id={purchase.idReservaCompra}/>}
            {status === 'VENCIDA' && <p className="text-sm text-muted-foreground">La reserva venció; los cupos y las sillas ya fueron liberados. Puedes hacer una nueva búsqueda.</p>}
          </Panel>
        })}
        {!items.length && <Panel className="text-center"><h2 className="font-semibold">No hay reservas con estos filtros</h2><p className="mt-1 text-sm text-muted-foreground">Busca vuelos para crear una nueva reserva o compra.</p><Link href="/vuelos" className="mt-3 inline-block text-primary underline">Buscar vuelos</Link></Panel>}
      </div>
      {total > porPagina && <nav aria-label="Paginación de mis reservas" className="mt-5 flex items-center justify-between text-sm">
        {pagina > 1 ? <Link className="text-primary underline" href={pageHref(filtros, pagina - 1)}>Anterior</Link> : <span/>}
        <span>{total} registro(s) · página {pagina} de {totalPaginas}</span>
        {pagina < totalPaginas ? <Link className="text-primary underline" href={pageHref(filtros, pagina + 1)}>Siguiente</Link> : <span/>}
      </nav>}
  </PageShell>
}

function pageHref(filters: { estado?: string; desde?: string; hasta?: string; vuelo?: string }, pagina: number) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value && key !== 'pagina') params.set(key, value)
  params.set('pagina', String(pagina))
  return `/mis-reservas?${params.toString()}`
}
