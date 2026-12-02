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
    startTransition(async () => {
      const result = await buscarVuelosMulticriterio(data)
      setResultado(result)
      if (!result.success) toast.error(result.message || 'Revisa los filtros.')
    })
  }
  return <PageShell titulo="Buscar vuelos" descripcion="Combina los filtros que necesites para consultar rutas programadas." ancho="max-w-6xl">
    <form onSubmit={buscar} className="mb-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-1 text-sm">Código de vuelo<input name="codigo" maxLength={30} placeholder="SGTA-000123" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Origen<select name="origenId" value={origenId} onChange={(event) => setOrigenId(event.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier ciudad</option>{opcionesOrigen.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm">Destino<select name="destinoId" value={destinoId} onChange={(event) => setDestinoId(event.target.value)} className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier ciudad</option>{opcionesDestino.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm">Fecha de salida<input name="fecha" type="date" min={fechaMinima} defaultValue={fechaMinima} required className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Hora desde<input name="horaDesde" type="time" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Hora hasta<input name="horaHasta" type="time" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Precio desde (COP)<input name="costoMinimo" type="number" min="0" step="any" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Precio hasta (COP)<input name="costoMaximo" type="number" min="0" step="any" className="h-10 rounded-md border bg-background px-3" /></label>
      <label className="flex flex-col gap-1 text-sm">Tipo de vuelo<select name="tipo" value={tipo} onChange={(event) => cambiarTipo(event.target.value as '' | 'NACIONAL' | 'INTERNACIONAL')} className="h-10 rounded-md border bg-background px-3"><option value="">Cualquier tipo</option><option value="NACIONAL">Nacional</option><option value="INTERNACIONAL">Internacional</option></select></label>
      <div className="flex items-end gap-2 lg:col-span-4"><Button type="submit" disabled={pendiente}>{pendiente ? 'Buscando…' : 'Buscar vuelos'}</Button><a href="/noticias/promociones" className={cn(buttonVariants({ variant: 'outline' }))}>Promociones vigentes</a></div>
    </form>
    {resultado && <section aria-live="polite" className="space-y-4"><h2 className="font-heading text-xl font-semibold">Resultados</h2>{resultado.message && !(resultado.vuelos?.length || resultado.itinerarios?.length) && <Panel><p>{resultado.message}</p></Panel>}{(resultado.vuelos?.length || resultado.itinerarios?.length) ? <p className="text-sm text-muted-foreground">{resultado.message}</p> : null}<FlightList showFilters={false} flights={[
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
