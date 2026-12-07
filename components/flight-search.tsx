'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { toast } from 'sonner'
import { buscarVuelosMulticriterio, type ResultadoBusqueda } from '@/app/actions/busqueda'
import { PageShell, Panel } from '@/components/page-shell'
import { FlightList, type FlightListItemData } from '@/components/flight-list'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import type { CiudadRuta } from '@/lib/vuelos'
import { cn } from '@/lib/utils'

export function FlightSearch({ ciudades, fechaMinima, initialResult }: { ciudades: CiudadRuta[]; fechaMinima: string; initialResult: ResultadoBusqueda }) {
  const [resultado, setResultado] = useState<ResultadoBusqueda | null>(initialResult)
  const [pendiente, startTransition] = useTransition()
  const [fecha, setFecha] = useState(fechaMinima)
  const [fechaBuscada, setFechaBuscada] = useState<string | null>(null)
  const [fechaActiva, setFechaActiva] = useState<string | null>(null)
  const [filtrosBusqueda, setFiltrosBusqueda] = useState<[string, string][]>([])
  const [tipo, setTipo] = useState<'' | 'NACIONAL' | 'INTERNACIONAL'>('')
  const [origenId, setOrigenId] = useState('')
  const [destinoId, setDestinoId] = useState('')
  const opcionesOrigen = ciudades.filter((ciudad) => tipo === 'NACIONAL'
    ? ciudad.pais === 'Colombia'
    : tipo === 'INTERNACIONAL' ? ciudad.pais === 'Colombia' : true)
  const opcionesDestino = ciudades.filter((ciudad) => tipo === 'NACIONAL'
    ? ciudad.pais === 'Colombia'
    : tipo === 'INTERNACIONAL' ? ciudad.esDestinoInternacional : true)

  function cambiarTipo(nextTipo: '' | 'NACIONAL' | 'INTERNACIONAL') {
    setTipo(nextTipo)
    if (origenId && !ciudades.some((ciudad) => String(ciudad.idCiudad) === origenId && (nextTipo === '' || ciudad.pais === 'Colombia'))) {
      setOrigenId('')
    }
    if (destinoId && !ciudades.some((ciudad) => String(ciudad.idCiudad) === destinoId && (nextTipo === '' || (nextTipo === 'NACIONAL' ? ciudad.esCapitalNacional : ciudad.esDestinoInternacional)))) {
      setDestinoId('')
    }
  }

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values = [...data.entries()].map(([key, value]) => [key, String(value)] as [string, string])
    const date = String(data.get('fecha') ?? fechaMinima)
    setFiltrosBusqueda(values)
    setFechaBuscada(date)
    setFechaActiva(date)
    setFecha(date)
    startTransition(async () => {
      const result = await buscarVuelosMulticriterio(data)
      setResultado(result)
      if (!result.success) toast.error(result.message || 'Revisa los filtros.')
    })
  }
  function seleccionarFecha(date: string) {
    if (!fechaBuscada || date < fechaMinima || date === fechaActiva) return
    setFecha(date)
    setFechaBuscada(date)
    setFechaActiva(date)
    const data = new FormData()
    for (const [key, value] of filtrosBusqueda) data.set(key, key === 'fecha' ? date : value)
    startTransition(async () => {
      setResultado(null)
      const result = await buscarVuelosMulticriterio(data, false)
      setResultado(result)
      if (!result.success) toast.error(result.message || 'No fue posible consultar esta fecha.')
    })
  }
  const fechasPestanas = fechaBuscada ? Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${fechaBuscada}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index - 3)
    return date.toISOString().slice(0, 10)
  }) : []
  return <PageShell titulo="Buscar vuelos" descripcion="Combina los filtros que necesites para consultar rutas programadas." ancho="max-w-6xl">
    <form onSubmit={buscar} className="mb-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-1 text-sm">Código de vuelo<input name="codigo" maxLength={30} placeholder="SGTA-000123" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Origen<select name="origenId" value={origenId} onChange={(event) => setOrigenId(event.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier ciudad</option>{opcionesOrigen.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm">Destino<select name="destinoId" value={destinoId} onChange={(event) => setDestinoId(event.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier ciudad</option>{opcionesDestino.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm">Fecha de salida<input name="fecha" type="date" min={fechaMinima} value={fecha} onChange={(event) => setFecha(event.target.value)} required className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Hora desde<input name="horaDesde" type="time" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Hora hasta<input name="horaHasta" type="time" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Precio desde (COP)<input name="costoMinimo" type="number" min="0" step="any" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Precio hasta (COP)<input name="costoMaximo" type="number" min="0" step="any" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Tipo de vuelo<select name="tipo" value={tipo} onChange={(event) => cambiarTipo(event.target.value as '' | 'NACIONAL' | 'INTERNACIONAL')} className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier tipo</option><option value="NACIONAL">Nacional</option><option value="INTERNACIONAL">Internacional</option></select></label>
      <div className="flex items-end gap-2 lg:col-span-4"><Button type="submit" disabled={pendiente}>{pendiente ? 'Buscando…' : 'Buscar vuelos'}</Button><a href="/noticias/promociones" className={cn(buttonVariants({ variant: 'outline' }))}>Promociones vigentes</a></div>
    </form>
    {fechaBuscada && <nav aria-label="Fechas cercanas" role="tablist" className="mb-4 grid grid-cols-7 gap-1 rounded-xl border bg-card p-2 sm:gap-2">
      {fechasPestanas.map((date, index) => {
        const dateObject = new Date(`${date}T00:00:00Z`)
        const label = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(dateObject)
        const selected = date === fechaActiva
        const disabled = date < fechaMinima || pendiente
        return <button key={date} type="button" role="tab" aria-selected={selected} disabled={disabled} onClick={() => seleccionarFecha(date)} className={cn('min-h-14 rounded-lg px-1 py-2 text-center text-[11px] leading-tight capitalize transition-colors sm:text-sm', selected ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-muted', disabled && !selected ? 'cursor-not-allowed opacity-40' : '')}>
          <span className="block sm:hidden">{date === fechaBuscada ? 'Buscada' : index - 3 < 0 ? `${Math.abs(index - 3)}−` : `+${index - 3}`}</span>
          <span className="hidden sm:block">{label}</span>
          <span className="hidden text-[10px] opacity-75 sm:block">{selected ? 'Fecha buscada' : index < 3 ? `${3-index} día${index === 2 ? '' : 's'} antes` : `${index-3} día${index === 4 ? '' : 's'} después`}</span>
        </button>
      })}
    </nav>}
    {pendiente && fechaBuscada && <Panel><p>Buscando vuelos para el {new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${fecha}T00:00:00Z`))}…</p></Panel>}
    {resultado && <section aria-live="polite" role={fechaBuscada ? 'tabpanel' : undefined} className="space-y-4"><h2 className="font-heading text-xl font-semibold">Resultados{fechaActiva ? ` · ${new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${fechaActiva}T00:00:00Z`))}` : ''}</h2>{resultado.message && !(resultado.vuelos?.length || resultado.itinerarios?.length) && <Panel><p>{resultado.message}</p></Panel>}{(resultado.vuelos?.length || resultado.itinerarios?.length) ? <p className="text-sm text-muted-foreground">{resultado.message}</p> : null}<FlightList showFilters={false} flights={[
      ...(resultado.vuelos ?? []).map((vuelo): FlightListItemData => {
      const opciones = [
        vuelo.disponiblesEconomica > 0 ? Number(vuelo.promociones.find((promo) => promo.clase === 'CLASE_ECONOMICA' && promo.cupos > 0)?.tarifa ?? vuelo.costoEconomica) : undefined,
        vuelo.disponiblesPrimera > 0 ? Number(vuelo.promociones.find((promo) => promo.clase === 'PRIMERA_CLASE' && promo.cupos > 0)?.tarifa ?? vuelo.costoPrimera) : undefined,
      ].filter((precio): precio is number => precio !== undefined)
      return { id: vuelo.id, code: vuelo.codigo, origin: vuelo.origen, destination: vuelo.destino, image: vuelo.imagenDestino, date: vuelo.fechaSalida, time: vuelo.horaSalida, price: Math.min(...opciones), seats: vuelo.disponiblesPrimera + vuelo.disponiblesEconomica, promotion: vuelo.promociones.length > 0, tag: vuelo.tipo }
      }),
      ...(resultado.itinerarios ?? []).map((itinerario): FlightListItemData => ({
        id: itinerario.id, href: `/itinerarios/${itinerario.vueloIds.join('-')}`, code: itinerario.codigo,
        origin: itinerario.origen, destination: itinerario.destino, image: itinerario.imagenDestino,
        date: itinerario.fechaSalida, time: itinerario.horaSalida,
        price: Number(itinerario.costo), seats: Math.max(itinerario.disponiblesPrimera, itinerario.disponiblesEconomica),
        promotion: false, tag: `1 escala en ${itinerario.escala}`,
      })),
    ]} /></section>}
  </PageShell>
}
