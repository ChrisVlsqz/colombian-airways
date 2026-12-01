import Link from 'next/link'
import { PageShell, Panel } from '@/components/page-shell'
import { buttonVariants } from '@/components/ui/button-variants'
import { CancelarVueloForm, ProgramarVueloForm } from '@/components/vuelos-admin-forms'
import { requerirUsuario } from '@/lib/session'
import { buscarVuelosRealizados, conteosDeEdicionVuelos, listaCiudadesActivas, vuelosProgramados } from '@/app/actions/vuelos'
import { cn } from '@/lib/utils'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { VuelosSubtabs } from '@/components/vuelos-subtabs'
import { archivarVuelosRealizados as sincronizarVuelos } from '@/lib/archivar-vuelos'

export const metadata = { title: 'Administración de vuelos' }

export default async function AdministrarVuelosPage({ searchParams }: { searchParams: Promise<{ codigo?: string; origen?: string; destino?: string; desde?: string; hasta?: string; estado?: string; tipo?: string; pagina?: string; vista?: string }> }) {
  await requerirUsuario(['administrador'])
  await sincronizarVuelos()
  const filters = await searchParams
  const vista = ['programar', 'cancelados', 'programados', 'realizados'].includes(filters.vista ?? '') ? filters.vista as 'programar' | 'cancelados' | 'programados' | 'realizados' : 'programar'
  const [ciudades, page] = await Promise.all([vista === 'programar' ? listaCiudadesActivas() : Promise.resolve([]), vista === 'realizados' ? buscarVuelosRealizados(filters) : vuelosProgramados({ ...filters, estado: vista === 'cancelados' ? 'CANCELADO' : 'PROGRAMADO' })])
  const rows = page.rows
  const programados = rows.filter((r) => r.vuelo.estado === 'PROGRAMADO')
  const cancelados = rows.filter((r) => r.vuelo.estado === 'CANCELADO')
  const realizados = rows.filter((r) => r.vuelo.estado === 'REALIZADO')
  const conteosEdicion = await conteosDeEdicionVuelos(programados.map(({ vuelo: f }) => f.idVuelo))
  const opciones = ciudades.map((c) => ({
    idCiudad: c.idCiudad, nombre: c.nombre, pais: c.pais, zonaHoraria: c.zonaHoraria,
    esCapitalNacional: c.esCapitalNacional, esOrigenInternacional: c.esOrigenInternacional,
    esDestinoInternacional: c.esDestinoInternacional, categoriaConectividad: c.categoriaConectividad as 'HUB_NACIONAL' | 'HUB_INTERNACIONAL' | 'IMPORTANTE_TURISTICA' | 'SECUNDARIA' | 'INTERNACIONAL',
  }))
  const tarjetas = programados.map(({ vuelo: f, origen, destino, imagenDestino, zonaOrigen, zonaDestino }) => {
    const actividad = conteosEdicion[f.idVuelo] ?? { vendidos: 0, reservasVigentes: 0 }
    const editable = actividad.vendidos === 0 && actividad.reservasVigentes === 0
    const mensajeNoEditable = 'No editable: este vuelo ya tiene tiquetes vendidos o reservas vigentes.'
    return <Panel key={f.idVuelo} className="grid gap-4 lg:grid-cols-[1fr_auto]">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{f.codigoVuelo}</span><span className="rounded-full bg-accent px-2.5 py-1 text-xs">{f.tipo}</span><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800">Programado</span></div>
        <p className="text-sm">{origen} → {destino}</p>
        <FlightTimeZones salidaFecha={f.fechaSalida} salidaHora={f.horaSalida} llegadaFecha={f.fechaLlegada} llegadaHora={f.horaLlegada} duracionMinutos={f.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino} />
        <p className="text-sm">Económica COP {Number(f.costoEconomica).toLocaleString('es-CO')} · Primera COP {Number(f.costoPrimera).toLocaleString('es-CO')} · capacidad primera {f.capacidadPrimera} · capacidad económica {f.capacidadEconomica}</p>
        {imagenDestino && <img src={imagenDestino} alt={`Destino ${destino}`} className="mt-3 h-auto w-full max-w-sm object-contain" />}
      </div>
      <div className="flex flex-col gap-2 lg:min-w-40">
        {editable
          ? <Link className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))} href={`/admin/vuelos/${f.idVuelo}/editar`}>Editar</Link>
          : <div className="space-y-1"><button type="button" disabled title={mensajeNoEditable} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full cursor-not-allowed opacity-60')}>No editable</button><p className="text-xs text-muted-foreground">{mensajeNoEditable}</p></div>}
        <Link className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))} href={`/admin/vuelos/${f.idVuelo}/promocion`}>Gestionar promoción</Link>
        <CancelarVueloForm idVuelo={f.idVuelo} codigo={f.codigoVuelo} />
      </div>
    </Panel>
  })
  return <PageShell titulo="Vuelos" descripcion="Programa y consulta vuelos.">
    <VuelosSubtabs actual={vista}/>
    <div className="space-y-8">
      {vista === 'programar' && <Panel><h2 className="mb-5 font-heading text-xl font-semibold">Programar vuelo</h2><ProgramarVueloForm ciudades={opciones} /></Panel>}
      {vista !== 'programar' && <>
      <form method="get" className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="vista" value={vista}/>
        <input name="codigo" defaultValue={filters.codigo} placeholder="Código de vuelo" className="h-10 rounded-md border bg-background px-3" />
        <input name="origen" defaultValue={filters.origen} placeholder="Origen" className="h-10 rounded-md border bg-background px-3" />
        <input name="destino" defaultValue={filters.destino} placeholder="Destino" className="h-10 rounded-md border bg-background px-3" />
        <input name="desde" type="date" aria-label="Salida desde" defaultValue={filters.desde} className="h-10 rounded-md border bg-background px-3" />
        <input name="hasta" type="date" aria-label="Salida hasta" defaultValue={filters.hasta} className="h-10 rounded-md border bg-background px-3" />
        <select name="tipo" defaultValue={filters.tipo ?? ''} className="h-10 rounded-md border bg-background px-3"><option value="">Todas las rutas</option><option value="NACIONAL">Nacional</option><option value="INTERNACIONAL">Internacional</option></select>
        <div className="flex gap-2"><button className="h-10 rounded-md bg-primary px-4 text-primary-foreground">Buscar</button><Link className={cn(buttonVariants({ variant: 'outline' }), 'h-10')} href={`/admin/vuelos?vista=${vista}`}>Limpiar</Link></div>
      </form>
      <p className="text-sm text-muted-foreground">{page.total} vuelo(s) · página {page.pagina} de {Math.max(1, Math.ceil(page.total / page.porPagina))}</p>
      {vista === 'programados' && <section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Vuelos programados</h2>
        {tarjetas.length ? tarjetas : <Panel><p className="text-sm text-muted-foreground">No hay vuelos programados.</p></Panel>}
      </section>}
      {vista === 'cancelados' && <section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Vuelos cancelados</h2>
        {cancelados.length ? cancelados.map(({ vuelo: f, origen, destino, imagenDestino, zonaOrigen, zonaDestino }) => <Panel key={f.idVuelo} className="flex flex-wrap items-center justify-between gap-3"><div><p><strong>{f.codigoVuelo}</strong> · {origen} → {destino}</p><FlightTimeZones salidaFecha={f.fechaSalida} salidaHora={f.horaSalida} llegadaFecha={f.fechaLlegada} llegadaHora={f.horaLlegada} duracionMinutos={f.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino} />{imagenDestino && <img src={imagenDestino} alt={`Destino ${destino}`} className="mt-3 h-auto w-full max-w-sm object-contain"/>}</div><span className="rounded-full bg-destructive/10 px-3 py-1 text-sm text-destructive">Cancelado</span></Panel>) : <Panel><p className="text-sm text-muted-foreground">No hay vuelos cancelados.</p></Panel>}
      </section>}
      {vista === 'realizados' && <section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Vuelos realizados</h2>{realizados.length ? realizados.map(({ vuelo: f, origen, destino, imagenDestino, zonaOrigen, zonaDestino }) => <Panel key={f.idVuelo}><div className="flex flex-wrap items-center gap-2"><strong>{f.codigoVuelo}</strong><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{f.tipo}</span><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800">Realizado</span></div><p className="mt-2 text-sm">{origen} → {destino}</p><FlightTimeZones salidaFecha={f.fechaSalida} salidaHora={f.horaSalida} llegadaFecha={f.fechaLlegada} llegadaHora={f.horaLlegada} duracionMinutos={f.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino}/>{imagenDestino && <img src={imagenDestino} alt={`Destino ${destino}`} className="mt-3 h-auto w-full max-w-sm object-contain"/>}<p className="mt-1 text-sm text-muted-foreground">Económica COP {Number(f.costoEconomica).toLocaleString('es-CO')} · Primera COP {Number(f.costoPrimera).toLocaleString('es-CO')} · archivado {f.archivadoEn?.toLocaleString('es-CO') ?? '—'}</p></Panel>) : <Panel><p className="text-sm text-muted-foreground">No hay vuelos realizados para esos filtros.</p></Panel>}</section>}
      <nav aria-label="Paginación de vuelos" className="flex justify-between">
        {page.pagina > 1 ? <Link className={cn(buttonVariants({ variant: 'outline' }))} href={pageHref(filters, page.pagina - 1)}>Anterior</Link> : <span />}
        {page.pagina * page.porPagina < page.total ? <Link className={cn(buttonVariants({ variant: 'outline' }))} href={pageHref(filters, page.pagina + 1)}>Siguiente</Link> : null}
      </nav>
      </>}
    </div>
  </PageShell>
}

function pageHref(filters: Record<string, string | undefined>, pagina: number) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value && key !== 'pagina') params.set(key, value)
  params.set('pagina', String(pagina))
  return `/admin/vuelos?${params.toString()}`
}
