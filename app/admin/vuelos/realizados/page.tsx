import { PageShell, Panel } from '@/components/page-shell'
import { buscarVuelosRealizados } from '@/app/actions/vuelos'
import { requerirUsuario } from '@/lib/session'
import { FlightTimeZones } from '@/components/flight-time-zones'

export const metadata = { title: 'Vuelos realizados' }

export default async function VuelosRealizadosPage({ searchParams }: { searchParams: Promise<{ codigo?: string; fecha?: string; origen?: string; destino?: string }> }) {
  await requerirUsuario(['administrador'])
  const filters = await searchParams
  const vuelos = await buscarVuelosRealizados(filters)
  return <PageShell titulo="Vuelos realizados" descripcion="Archivo de solo lectura, ordenado desde el vuelo más reciente.">
    <form method="get" className="mb-5 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
      <input name="codigo" defaultValue={filters.codigo} placeholder="Código SGTA" className="h-10 rounded-md border bg-background px-3" />
      <input name="fecha" type="date" defaultValue={filters.fecha} className="h-10 rounded-md border bg-background px-3" />
      <input name="origen" defaultValue={filters.origen} placeholder="Origen" className="h-10 rounded-md border bg-background px-3" />
      <input name="destino" defaultValue={filters.destino} placeholder="Destino" className="h-10 rounded-md border bg-background px-3" />
      <button className="h-10 rounded-md bg-primary px-4 text-primary-foreground">Filtrar</button>
    </form>
    <div className="space-y-3">{vuelos.length ? vuelos.map(({ vuelo: f, origen, destino, zonaOrigen, zonaDestino }) => <Panel key={f.idVuelo}>
      <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{f.codigoVuelo}</h2><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{f.tipo}</span><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800">Realizado</span></div>
      <p className="mt-2 text-sm">{origen} → {destino}</p><FlightTimeZones salidaFecha={f.fechaSalida} salidaHora={f.horaSalida} llegadaFecha={f.fechaLlegada} llegadaHora={f.horaLlegada} duracionMinutos={f.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino} />
      <p className="mt-1 text-sm text-muted-foreground">Duración {f.duracionMinutos} min · Económica COP {Number(f.costoEconomica).toLocaleString('es-CO')} · Primera COP {Number(f.costoPrimera).toLocaleString('es-CO')} · archivado {f.archivadoEn?.toLocaleString('es-CO') ?? '—'}</p>
    </Panel>) : <Panel><p className="text-sm text-muted-foreground">{filters.codigo || filters.fecha || filters.origen || filters.destino ? 'Ningún vuelo coincide con los filtros.' : 'Todavía no hay vuelos realizados.'}</p></Panel>}</div>
  </PageShell>
}
