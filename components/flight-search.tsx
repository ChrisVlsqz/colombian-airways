'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { toast } from 'sonner'
import { buscarVuelosMulticriterio, type ResultadoBusqueda, type VueloEncontrado } from '@/app/actions/busqueda'
import { FlightTimeZones } from '@/components/flight-time-zones'
import { ReservationIntentButton } from '@/components/reservation-intent-button'
import { PageShell, Panel } from '@/components/page-shell'
import { Button, buttonVariants } from '@/components/ui/button'
import type { CiudadRuta } from '@/lib/vuelos'
import { cn } from '@/lib/utils'

function CupoOpcion({ vuelo, clase, nombre }: { vuelo: VueloEncontrado; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; nombre: string }) {
  const promo = vuelo.promociones.find((p) => p.clase === clase && p.cupos > 0)
  const base = Number(clase === 'PRIMERA_CLASE' ? vuelo.costoPrimera : vuelo.costoEconomica)
  const precio = promo ? Number(promo.tarifa) : base
  const descuento = promo ? Math.round((1 - precio / base) * 100) : 0
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
    <div><p className="text-sm font-medium">{nombre} · {promo ? `${promo.cupos} cupos promocionales` : `capacidad registrada ${clase === 'PRIMERA_CLASE' ? vuelo.capacidadPrimera : vuelo.capacidadEconomica}`}</p><div className="flex items-baseline gap-2">{promo && <span className="text-sm text-muted-foreground line-through">COP {base.toLocaleString('es-CO')}</span>}<strong className={promo ? 'text-emerald-700' : ''}>COP {precio.toLocaleString('es-CO')}</strong>{promo && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">-{descuento}%</span>}</div></div>
    <ReservationIntentButton vueloId={vuelo.id} clase={clase} promocionId={promo?.id ?? null} label={promo ? 'Aprovechar promoción' : 'Reservar'} />
  </div>
}

function TarjetaVuelo({ vuelo }: { vuelo: VueloEncontrado }) {
  return <Panel className="overflow-hidden p-0">
    {vuelo.imagen && <img src={vuelo.imagen} alt={`Vuelo ${vuelo.codigo} ${vuelo.origen} a ${vuelo.destino}`} className="h-48 w-full object-cover" />}
    <div className="space-y-4 p-5"><div className="flex items-center justify-between gap-2"><span className="font-semibold">{vuelo.codigo}</span><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">{vuelo.tipo}</span></div>
      <h2 className="font-heading text-xl font-semibold">{vuelo.origen} → {vuelo.destino}</h2>
      <FlightTimeZones salidaFecha={vuelo.fechaSalida} salidaHora={vuelo.horaSalida} llegadaFecha={vuelo.fechaLlegada} llegadaHora={vuelo.horaLlegada} duracionMinutos={vuelo.duracion} zonaOrigen={vuelo.zonaOrigen} zonaDestino={vuelo.zonaDestino} />
      <p className="text-xs text-muted-foreground">Cupos mostrados desde la capacidad registrada; las ventas y retenciones no se pueden descontar porque aún no existen sus tablas en la base de datos.</p>
      <div className="space-y-2"><CupoOpcion vuelo={vuelo} clase="PRIMERA_CLASE" nombre="Primera clase"/><CupoOpcion vuelo={vuelo} clase="CLASE_ECONOMICA" nombre="Clase económica"/></div>
    </div>
  </Panel>
}

export function FlightSearch({ ciudades }: { ciudades: CiudadRuta[] }) {
  const [resultado, setResultado] = useState<ResultadoBusqueda | null>(null)
  const [pendiente, startTransition] = useTransition()
  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await buscarVuelosMulticriterio(data)
      setResultado(result)
      if (!result.success) toast.error(result.message || 'Revisa los filtros.')
    })
  }
  return <PageShell titulo="Buscar vuelos" descripcion="Combina los filtros que necesites para consultar rutas programadas." ancho="max-w-6xl">
    <form onSubmit={buscar} className="mb-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-1 text-sm">Código de vuelo<input name="codigo" maxLength={30} placeholder="SGTA-000123" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Origen<select name="origenId" defaultValue="" className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier ciudad</option>{ciudades.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm">Destino<select name="destinoId" defaultValue="" className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier ciudad</option>{ciudades.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm">Fecha de salida<input name="fecha" type="date" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Hora desde<input name="horaDesde" type="time" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Hora hasta<input name="horaHasta" type="time" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Costo máximo (COP)<input name="costoMaximo" type="number" min="1" step="100" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Tipo de vuelo<select name="tipo" defaultValue="" className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier tipo</option><option value="NACIONAL">Nacional</option><option value="INTERNACIONAL">Internacional</option></select></label>
      <div className="flex items-end gap-2 lg:col-span-4"><Button type="submit" disabled={pendiente}>{pendiente ? 'Buscando…' : 'Buscar vuelos'}</Button><a href="/noticias/promociones" className={cn(buttonVariants({ variant: 'outline' }))}>Promociones vigentes</a></div>
    </form>
    {resultado && <section aria-live="polite" className="space-y-4"><h2 className="font-heading text-xl font-semibold">Resultados</h2>{resultado.message && !resultado.vuelos?.length && <Panel><p>{resultado.message}</p></Panel>}<div className="grid gap-4 md:grid-cols-2">{resultado.vuelos?.map((vuelo) => <TarjetaVuelo key={vuelo.id} vuelo={vuelo} />)}</div></section>}
  </PageShell>
}
