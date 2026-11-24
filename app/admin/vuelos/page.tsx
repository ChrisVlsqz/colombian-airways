import Link from 'next/link'
import { PageShell, Panel } from '@/components/page-shell'
import { buttonVariants } from '@/components/ui/button'
import { CancelarVueloForm, ProgramarVueloForm } from '@/components/vuelos-admin-forms'
import { requerirUsuario } from '@/lib/session'
import { conteosDeEdicionVuelos, listaCiudadesActivas, vuelosProgramados } from '@/app/actions/vuelos'
import { cn } from '@/lib/utils'
import { FlightTimeZones } from '@/components/flight-time-zones'

export const metadata = { title: 'Administración de vuelos' }

export default async function AdministrarVuelosPage() {
  await requerirUsuario(['administrador'])
  const [ciudades, rows] = await Promise.all([listaCiudadesActivas(), vuelosProgramados()])
  const programados = rows.filter((r) => r.vuelo.estado === 'PROGRAMADO')
  const cancelados = rows.filter((r) => r.vuelo.estado === 'CANCELADO')
  const conteosEdicion = await conteosDeEdicionVuelos(programados.map(({ vuelo: f }) => f.idVuelo))
  const opciones = ciudades.map((c) => ({
    idCiudad: c.idCiudad, nombre: c.nombre, pais: c.pais, zonaHoraria: c.zonaHoraria,
    esCapitalNacional: c.esCapitalNacional, esOrigenInternacional: c.esOrigenInternacional,
    esDestinoInternacional: c.esDestinoInternacional,
  }))
  const tarjetas = programados.map(({ vuelo: f, origen, destino, zonaOrigen, zonaDestino }) => {
    const actividad = conteosEdicion[f.idVuelo] ?? { vendidos: 0, reservasVigentes: 0 }
    const editable = actividad.vendidos === 0 && actividad.reservasVigentes === 0
    const mensajeNoEditable = 'No editable: este vuelo ya tiene tiquetes vendidos o reservas vigentes.'
    return <Panel key={f.idVuelo} className="grid gap-4 lg:grid-cols-[1fr_auto]">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{f.codigoVuelo}</span><span className="rounded-full bg-accent px-2.5 py-1 text-xs">{f.tipo}</span><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-800">Programado</span></div>
        <p className="text-sm">{origen} → {destino}</p>
        <FlightTimeZones salidaFecha={f.fechaSalida} salidaHora={f.horaSalida} llegadaFecha={f.fechaLlegada} llegadaHora={f.horaLlegada} duracionMinutos={f.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino} />
        <p className="text-sm">Económica COP {Number(f.costoEconomica).toLocaleString('es-CO')} · Primera COP {Number(f.costoPrimera).toLocaleString('es-CO')} · capacidad primera {f.capacidadPrimera} · capacidad económica {f.capacidadEconomica}</p>
        {f.imagen && <img src={f.imagen} alt={`Imagen del vuelo ${f.codigoVuelo}`} className="mt-3 h-32 max-w-sm rounded-lg object-cover" />}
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
  return <PageShell titulo="Administración de vuelos" descripcion="Programa rutas, edita vuelos y publica promociones."
    acciones={<Link className={cn(buttonVariants({ variant: 'outline' }))} href="/admin/vuelos/realizados">Consultar vuelos realizados</Link>}>
    <div className="space-y-8">
      <Panel><h2 className="mb-5 font-heading text-xl font-semibold">Programar vuelo</h2><ProgramarVueloForm ciudades={opciones} /></Panel>
      <section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Vuelos programados</h2>
        {tarjetas.length ? tarjetas : <Panel><p className="text-sm text-muted-foreground">No hay vuelos programados.</p></Panel>}
      </section>
      <section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Vuelos cancelados</h2>
        {cancelados.length ? cancelados.map(({ vuelo: f, origen, destino, zonaOrigen, zonaDestino }) => <Panel key={f.idVuelo} className="flex flex-wrap items-center justify-between gap-3"><div><p><strong>{f.codigoVuelo}</strong> · {origen} → {destino}</p><FlightTimeZones salidaFecha={f.fechaSalida} salidaHora={f.horaSalida} llegadaFecha={f.fechaLlegada} llegadaHora={f.horaLlegada} duracionMinutos={f.duracionMinutos} zonaOrigen={zonaOrigen} zonaDestino={zonaDestino} /></div><span className="rounded-full bg-destructive/10 px-3 py-1 text-sm text-destructive">Cancelado</span></Panel>) : <Panel><p className="text-sm text-muted-foreground">No hay vuelos cancelados.</p></Panel>}
      </section>
    </div>
  </PageShell>
}
