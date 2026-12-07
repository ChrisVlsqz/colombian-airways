'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { crearReserva } from '@/app/actions/reservas'
import { AlertaFormulario } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import { Campo } from '@/components/form-field'
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import type { OperacionInput } from '@/lib/reservas/reglas'
import { buscarVuelosDeRegresoConLimites } from '@/app/actions/busqueda'

type Genero = 'FEMENINO' | 'MASCULINO' | 'OTRO'
type Viajero = {
  documento: string
  nombres: string
  apellidos: string
  fechaNacimiento: string
  genero: Genero
  telefono: string
  correo: string
  nombreContacto: string
  telefonoContacto: string
}

type Resultado = { success: boolean; message: string; reservaId?: number; requiereAutenticacion?: boolean }
type VueloRegreso = { id: number; vueloIds: number[]; codigo: string; origen: string; destino: string; fechaSalida: string; horaSalida: string; fechaLlegada: string; horaLlegada: string; duracion: number; escalas: number; precio: string; clase: 'ECONOMICA' | 'PRIMERA'; zonaOrigen?: string; zonaDestino?: string }
type VueloResumen = { codigo: string; origen: string; destino: string; fechaSalida: string; horaSalida: string; fechaLlegada: string; horaLlegada: string; duracion: number; escalas: number; precio: number; precioEconomica?: number; precioPrimera?: number; clase: 'ECONOMICA' | 'PRIMERA'; zonaOrigen?: string; zonaDestino?: string }

function duracionLegible(minutos: number) { return `${Math.floor(minutos / 60)} h ${minutos % 60} min` }
function etiquetaGmt(zona?: string) {
  if (!zona) return 'UTC'
  try {
    const date = new Date('2026-01-15T12:00:00Z')
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zona, timeZoneName: 'longOffset' }).formatToParts(date)
    const offset = parts.find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
    return offset.replace('GMT', 'GMT')
  } catch { return 'UTC' }
}
function tarjetaVuelo(vuelo: VueloResumen) {
  return <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center"><div><p className="text-xs text-muted-foreground">Salida · {vuelo.origen}</p><p className="text-2xl font-bold tabular-nums">{vuelo.horaSalida.slice(0,5)} <span className="text-sm font-medium text-muted-foreground">({etiquetaGmt(vuelo.zonaOrigen)})</span></p><p className="text-xs text-muted-foreground">{vuelo.fechaSalida}</p></div><div className="flex items-center gap-2 text-xs text-muted-foreground sm:flex-col sm:px-3"><span>{duracionLegible(vuelo.duracion)}</span><span className="h-px w-10 bg-border sm:w-24" aria-hidden="true"/><span>{vuelo.escalas ? `${vuelo.escalas} escala${vuelo.escalas > 1 ? 's' : ''}` : 'Directo'}</span></div><div className="sm:text-right"><p className="text-xs text-muted-foreground">Llegada · {vuelo.destino}</p><p className="text-2xl font-bold tabular-nums">{vuelo.horaLlegada.slice(0,5)} <span className="text-sm font-medium text-muted-foreground">({etiquetaGmt(vuelo.zonaDestino)})</span></p><p className="text-xs text-muted-foreground">{vuelo.fechaLlegada}</p></div></div>
}

const viajeroVacio: Viajero = {
  documento: '', nombres: '', apellidos: '', fechaNacimiento: '', genero: 'OTRO',
  telefono: '', correo: '', nombreContacto: '', telefonoContacto: '',
}

export function OperacionForm({
  vueloId,
  vueloIds = [vueloId],
  promoId,
  claseInicial,
  vuelo,
  returnRoute,
  outboundFlight,
  datosCliente,
  operacionInicial,
  puedeAutocompletar = false,
  borradorKey,
}: {
  vueloId: number
  vueloIds?: number[]
  promoId?: number
  claseInicial: 'ECONOMICA' | 'PRIMERA'
  vuelo: string
  returnRoute: { originId: number; destinationId: number; minimumDate: string; maximumDate: string; vueloIdIda: number; vueloIdsIda: number[]; initialOptions: { id: number; codigo: string; fechaSalida: string; horaSalida: string }[] }
  outboundFlight: VueloResumen
  datosCliente: Viajero
  operacionInicial?: OperacionInput
  puedeAutocompletar?: boolean
  borradorKey: string
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const perfilViajeroAnterior = useRef<Viajero | null>(null)
  const [viajeros, setViajeros] = useState<Viajero[]>(operacionInicial?.viajeros ?? [{ ...viajeroVacio }])
  const [soyViajero, setSoyViajero] = useState(false)
  const [tipoTrayecto, setTipoTrayecto] = useState<'UNICO' | 'COMPLETO'>(operacionInicial?.tipoTrayecto ?? 'UNICO')
  const [clase, setClase] = useState<'ECONOMICA' | 'PRIMERA'>(operacionInicial?.clase ?? claseInicial)
  const [fechaRegreso, setFechaRegreso] = useState(operacionInicial?.regresoId ? (returnRoute.initialOptions.find((item) => item.id === operacionInicial.regresoId)?.fechaSalida ?? '') : '')
  const [returnFlightId, setReturnFlightId] = useState<number | null>(operacionInicial?.regresoId ?? null)
  const [vuelosRegreso, setVuelosRegreso] = useState<VueloRegreso[]>([])
  const [vueloRegreso, setVueloRegreso] = useState<VueloRegreso | null>(null)
  const [cargandoRegresos, setCargandoRegresos] = useState(false)
  const [errorRegresos, setErrorRegresos] = useState('')
  const [mostrarListaRegresos, setMostrarListaRegresos] = useState(true)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [pendiente, setPendiente] = useState(false)
  const [alertaCritica, setAlertaCritica] = useState('')
  const [borradorListo, setBorradorListo] = useState(false)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(borradorKey)
      if (raw && !operacionInicial) {
        const draft = JSON.parse(raw) as { vueloId?: number; viajeros?: Viajero[]; tipoTrayecto?: 'UNICO' | 'COMPLETO'; clase?: 'ECONOMICA' | 'PRIMERA'; fechaRegreso?: string; regresoId?: number }
        if (draft.vueloId === vueloId && Array.isArray(draft.viajeros) && draft.viajeros.length > 0 && draft.viajeros.length <= 5) {
          setViajeros(draft.viajeros)
          setTipoTrayecto(draft.tipoTrayecto === 'COMPLETO' ? 'COMPLETO' : 'UNICO')
          if (draft.clase === 'ECONOMICA' || draft.clase === 'PRIMERA') setClase(draft.clase)
          if (draft.fechaRegreso) setFechaRegreso(draft.fechaRegreso)
          if (Number.isSafeInteger(draft.regresoId)) setReturnFlightId(draft.regresoId!)
        }
      }
    } catch { sessionStorage.removeItem(borradorKey) }
    setBorradorListo(true)
  }, [borradorKey, vueloId, operacionInicial])

  useEffect(() => {
    if (!returnFlightId) return
    const selected = vuelosRegreso.find((option) => option.id === returnFlightId)
    if (selected) { setVueloRegreso(selected); setMostrarListaRegresos(false) }
  }, [returnFlightId, vuelosRegreso])

  useEffect(() => {
    if (!borradorListo) return
    sessionStorage.setItem(borradorKey, JSON.stringify({ vueloId, vueloIds, viajeros, tipoTrayecto, clase, fechaRegreso, regresoId: vueloRegreso?.id ?? returnFlightId }))
  }, [borradorListo, borradorKey, vueloId, vueloIds, viajeros, tipoTrayecto, clase, fechaRegreso, vueloRegreso, returnFlightId])

  useEffect(() => {
    if (!fechaRegreso || tipoTrayecto !== 'COMPLETO') { setVuelosRegreso([]); setVueloRegreso(null); return }
    let cancelado = false
    setCargandoRegresos(true); setErrorRegresos('')
    void buscarVuelosDeRegresoConLimites({ origenId: returnRoute.originId, destinoId: returnRoute.destinationId, fecha: fechaRegreso, vueloIdIda: returnRoute.vueloIdIda, vueloIdsIda: returnRoute.vueloIdsIda, clase }).then((result) => {
      if (cancelado) return
      if (!result.success) { setVuelosRegreso([]); setErrorRegresos(result.message ?? 'No fue posible cargar los vuelos.'); return }
      setVuelosRegreso(result.vuelos)
    }).catch(() => { if (!cancelado) setErrorRegresos('No fue posible consultar los vuelos de regreso.') }).finally(() => { if (!cancelado) setCargandoRegresos(false) })
    return () => { cancelado = true }
  }, [fechaRegreso, tipoTrayecto, clase, returnRoute.originId, returnRoute.destinationId, returnRoute.vueloIdIda, returnRoute.vueloIdsIda])

  function actualizarViajero(index: number, campo: keyof Viajero, valor: string) {
    setViajeros((actuales) => actuales.map((viajero, i) => i === index
      ? { ...viajero, [campo]: campo === 'genero' ? valor as Genero : valor }
      : viajero))
  }

  function cambiarAutocompletado(activo: boolean) {
    setSoyViajero(activo)
    if (activo) {
      perfilViajeroAnterior.current = { ...viajeros[0] }
      setViajeros((actuales) => [{ ...actuales[0], ...datosCliente }, ...actuales.slice(1)])
    } else {
      const anterior = perfilViajeroAnterior.current
      if (anterior) setViajeros((actuales) => [anterior, ...actuales.slice(1)])
      perfilViajeroAnterior.current = null
    }
  }

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendiente) return
    const form = new FormData(event.currentTarget)
    form.set('vueloId', String(vueloId))
    if (vueloIds.length > 1) form.set('segmentoIds', JSON.stringify(vueloIds))
    form.set('tipoTrayecto', tipoTrayecto)
    form.set('clase', clase)
    form.set('viajeros', JSON.stringify(viajeros))
    form.set('regresoId', tipoTrayecto === 'COMPLETO' ? String(vueloRegreso?.vueloIds[0] ?? '') : '')
    form.set('regresoSegmentoIds', tipoTrayecto === 'COMPLETO' ? JSON.stringify(vueloRegreso?.vueloIds ?? []) : '')
    if (tipoTrayecto === 'COMPLETO' && !vueloRegreso) { setErrorRegresos('Selecciona un vuelo de regreso para continuar.'); document.getElementById('seleccion-regreso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return }
    if (promoId) form.set('promoId', String(promoId))

    setPendiente(true)
    setResultado(null)
    try {
      const result: Resultado = await crearReserva(form)
      setResultado(result)
      if (result.success && result.requiereAutenticacion) {
        toast.success(result.message)
        router.push('/iniciar-sesion?continuar=1')
        return
      }
      if (!result.success) {
        toast.error(result.message)
        if (/menor|adulto/i.test(result.message)) setAlertaCritica(result.message)
        return
      }
      toast.success(result.message)
      sessionStorage.removeItem(borradorKey)
      if (result.reservaId) router.push(`/reservar/confirmacion?reservaId=${result.reservaId}&codigo=${encodeURIComponent(result.message.match(/SGTA-RSV-[A-Z0-9]+/)?.[0] ?? '')}`)
      else router.push('/mis-reservas')
      router.refresh()
    } catch {
      const failure = { success: false, message: 'No fue posible completar la operación. Revisa los datos e inténtalo nuevamente.' }
      setResultado(failure)
      toast.error(failure.message)
    } finally {
      setPendiente(false)
    }
  }

  return <>
    <form ref={formRef} onSubmit={enviar} className="space-y-6" noValidate>
      <input type="hidden" name="vueloId" value={vueloId} />
      {vueloIds.length > 1 && <input type="hidden" name="segmentoIds" value={JSON.stringify(vueloIds)} />}
      <input type="hidden" name="promoId" value={promoId ?? ''} />
      <input type="hidden" name="tipoTrayecto" value={tipoTrayecto} />
      <input type="hidden" name="clase" value={clase} />
      <input type="hidden" name="viajeros" value={JSON.stringify(viajeros)} />
      <input type="hidden" name="regresoId" value={tipoTrayecto === 'COMPLETO' ? vueloRegreso?.id ?? '' : ''} />
      <input type="hidden" name="regresoSegmentoIds" value={tipoTrayecto === 'COMPLETO' ? JSON.stringify(vueloRegreso?.vueloIds ?? []) : ''} />

      <fieldset className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <legend className="px-2 text-sm font-semibold">1 · Trayecto y clase</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">Trayecto
            <select value={tipoTrayecto} onChange={(event) => { const value = event.target.value as 'UNICO' | 'COMPLETO'; setTipoTrayecto(value); if (value === 'UNICO') { setVueloRegreso(null); setFechaRegreso(''); setErrorRegresos('') } }} className="h-10 rounded-md border bg-background px-3">
              <option value="UNICO">Solo ida</option>
              <option value="COMPLETO">Ida y vuelta</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Clase
            <select value={clase} onChange={(event) => setClase(event.target.value as 'ECONOMICA' | 'PRIMERA')} className="h-10 rounded-md border bg-background px-3">
              <option value="ECONOMICA">Económica</option>
              <option value="PRIMERA">Primera clase</option>
            </select>
          </label>
        </div>
      </fieldset>

      <section aria-labelledby="vuelo-ida-titulo" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Itinerario · Ida</p><h2 id="vuelo-ida-titulo" className="mt-1 font-heading text-lg font-semibold">2 · Tu vuelo de ida</h2><p className="text-sm text-muted-foreground">{outboundFlight.codigo} · {clase === 'PRIMERA' ? 'Primera clase' : 'Económica'}</p></div>
        {tarjetaVuelo({ ...outboundFlight, precio: clase === 'PRIMERA' ? outboundFlight.precioPrimera ?? outboundFlight.precio : outboundFlight.precioEconomica ?? outboundFlight.precio, clase })}
        <div className="border-t pt-3"><p className="text-lg font-bold">Vuelo de ida · COP {(clase === 'PRIMERA' ? outboundFlight.precioPrimera ?? outboundFlight.precio : outboundFlight.precioEconomica ?? outboundFlight.precio).toLocaleString('es-CO')} <span className="text-xs font-normal text-muted-foreground">por viajero</span></p></div>
      </section>

      {tipoTrayecto === 'COMPLETO' && <section id="seleccion-regreso" aria-labelledby="regreso-titulo" className="space-y-4 rounded-xl border border-primary/30 bg-card p-4 ring-1 ring-primary/10 sm:p-5">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{vueloRegreso ? 'Regreso seleccionado' : 'Paso pendiente'}</p><h2 id="regreso-titulo" className="mt-1 font-heading text-lg font-semibold">3 · Elige tu vuelo de regreso</h2><p className="text-sm text-muted-foreground">Ruta {vueloRegreso?.origen ?? 'de vuelta'} → {vueloRegreso?.destino ?? 'de ida'} · {clase === 'PRIMERA' ? 'Primera clase' : 'Económica'}</p></div>
        <label className="flex max-w-sm flex-col gap-1.5 text-sm font-medium">Fecha de regreso
          <input type="date" required min={returnRoute.minimumDate} max={returnRoute.maximumDate} value={fechaRegreso} onChange={(event) => { setFechaRegreso(event.target.value); setVueloRegreso(null); setMostrarListaRegresos(true); setErrorRegresos('') }} className="h-10 rounded-md border bg-background px-3" />
          <span className="text-xs font-normal text-muted-foreground">El regreso debe despegar al menos 12 horas después de la llegada al destino.</span>
        </label>
        {vueloRegreso && !mostrarListaRegresos ? <article className="space-y-4 rounded-lg border-2 border-primary bg-primary/[0.035] p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Vuelo seleccionado · {vueloRegreso.codigo}</span><span className="rounded-full border px-2.5 py-1 text-xs">{clase === 'PRIMERA' ? 'Primera clase' : 'Económica'}</span></div>
          {tarjetaVuelo({ ...vueloRegreso, precio: Number(vueloRegreso.precio), clase })}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><span className="text-lg font-bold">Vuelo de regreso · COP {Number(vueloRegreso.precio).toLocaleString('es-CO')} <span className="text-xs font-normal text-muted-foreground">por viajero</span></span><Button type="button" variant="outline" onClick={() => setMostrarListaRegresos(true)}>Cambiar vuelo</Button></div>
        </article> : <>
          <div className="flex items-center justify-between"><p className="text-sm font-medium">{cargandoRegresos ? 'Buscando vuelos disponibles…' : fechaRegreso ? `${vuelosRegreso.length} vuelo${vuelosRegreso.length === 1 ? '' : 's'} disponible${vuelosRegreso.length === 1 ? '' : 's'}` : 'Selecciona una fecha para consultar vuelos'}</p>{vuelosRegreso.length > 3 && <span className="text-xs text-muted-foreground">Desliza para ver más ↓</span>}</div>
          {errorRegresos && <AlertaFormulario tipo="error">{errorRegresos}</AlertaFormulario>}
          {fechaRegreso && !cargandoRegresos && !errorRegresos && vuelosRegreso.length === 0 ? <div className="rounded-lg border border-dashed p-6 text-center"><p className="font-medium">No hay vuelos disponibles para esta fecha.</p><p className="mt-1 text-sm text-muted-foreground">Prueba otra fecha para ver más opciones de regreso.</p></div> : null}
          {vuelosRegreso.length > 0 && <div className="max-h-[30rem] space-y-3 overflow-y-auto overscroll-contain pr-2" aria-label="Vuelos de regreso disponibles">
            {vuelosRegreso.map((option) => <article key={option.id} className="rounded-lg border p-4 transition-colors hover:border-primary/50"><div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">{option.codigo} · {option.origen} → {option.destino}</span><span className="rounded-full border px-2.5 py-1 text-xs">{clase === 'PRIMERA' ? 'Primera clase' : 'Económica'}</span></div><div className="my-4">{tarjetaVuelo({ ...option, precio: Number(option.precio), clase })}</div><div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><span className="text-lg font-bold">COP {Number(option.precio).toLocaleString('es-CO')}</span><Button type="button" size="sm" onClick={() => { setVueloRegreso(option); setReturnFlightId(option.id); setMostrarListaRegresos(false); setErrorRegresos('') }}>Seleccionar regreso</Button></div></article>)}
          </div>}
        </>}
      </section>}

      <section aria-labelledby="datos-viajeros-titulo" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Paso {tipoTrayecto === 'COMPLETO' ? '4' : '3'} · Final</p><h2 id="datos-viajeros-titulo" className="font-heading text-lg font-semibold">Datos de los viajeros</h2><p className="text-sm text-muted-foreground">{vuelo} · Completa la información de cada pasajero.</p></div>
        {puedeAutocompletar && <label className="flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium"><input type="checkbox" checked={soyViajero} onChange={(event) => cambiarAutocompletado(event.target.checked)} />Yo soy uno de los viajeros</label>}
      </section>
      <section aria-label="Formulario de viajeros" className="space-y-4">
      <div className="space-y-4">
        {viajeros.map((viajero, index) => <fieldset key={index} className="rounded-xl border border-primary/20 bg-primary/[0.02] p-4">
          <legend className="px-1 font-semibold">Viajero {index + 1}</legend>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Campo etiqueta="Documento *" name={`documento-${index}`} autoComplete="off" required value={viajero.documento} onChange={(event) => actualizarViajero(index, 'documento', event.target.value)} />
            <Campo etiqueta="Nombres *" name={`nombres-${index}`} required value={viajero.nombres} onChange={(event) => actualizarViajero(index, 'nombres', event.target.value)} />
            <Campo etiqueta="Apellidos *" name={`apellidos-${index}`} required value={viajero.apellidos} onChange={(event) => actualizarViajero(index, 'apellidos', event.target.value)} />
            <Campo etiqueta="Fecha de nacimiento *" name={`fechaNacimiento-${index}`} type="date" required value={viajero.fechaNacimiento} onChange={(event) => actualizarViajero(index, 'fechaNacimiento', event.target.value)} />
            <label className="flex flex-col gap-1.5 text-sm font-medium">Género *
              <select name={`genero-${index}`} required value={viajero.genero} onChange={(event) => actualizarViajero(index, 'genero', event.target.value)} className="h-10 rounded-md border bg-background px-3">
                <option value="FEMENINO">Femenino</option><option value="MASCULINO">Masculino</option><option value="OTRO">Otro</option>
              </select>
            </label>
            <Campo etiqueta="Teléfono *" name={`telefono-${index}`} type="tel" autoComplete="tel" required value={viajero.telefono} onChange={(event) => actualizarViajero(index, 'telefono', event.target.value)} />
            <Campo etiqueta="Correo electrónico *" name={`correo-${index}`} type="email" autoComplete="email" required value={viajero.correo} onChange={(event) => actualizarViajero(index, 'correo', event.target.value)} />
            <Campo etiqueta="Nombre del contacto de emergencia *" name={`nombreContacto-${index}`} required value={viajero.nombreContacto} onChange={(event) => actualizarViajero(index, 'nombreContacto', event.target.value)} />
            <Campo etiqueta="Teléfono del contacto *" name={`telefonoContacto-${index}`} type="tel" required value={viajero.telefonoContacto} onChange={(event) => actualizarViajero(index, 'telefonoContacto', event.target.value)} />
          </div>
          {index > 0 && <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => setViajeros((actuales) => actuales.filter((_, i) => i !== index))}>Quitar viajero</Button>}
        </fieldset>)}
        {viajeros.length < 5 && <Button type="button" variant="outline" onClick={() => setViajeros((actuales) => [...actuales, { ...viajeroVacio }])}>Agregar otro viajero</Button>}
      </div>

      <section aria-labelledby="total-reserva-titulo" className="rounded-xl border-2 border-primary/40 bg-primary/[0.035] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Estimado · {viajeros.length} {viajeros.length === 1 ? 'viajero' : 'viajeros'}</p><h2 id="total-reserva-titulo" className="mt-1 font-heading text-lg font-semibold">Total estimado del itinerario</h2><p className="text-sm text-muted-foreground">{tipoTrayecto === 'COMPLETO' ? 'Ida y regreso' : 'Solo ida'} · {clase === 'PRIMERA' ? 'Primera clase' : 'Económica'} · El valor final se confirmará al reservar.</p></div>
          <p className="text-2xl font-bold tabular-nums">COP {((clase === 'PRIMERA' ? outboundFlight.precioPrimera ?? outboundFlight.precio : outboundFlight.precioEconomica ?? outboundFlight.precio) + (tipoTrayecto === 'COMPLETO' && vueloRegreso ? Number(vueloRegreso.precio) : 0)) * viajeros.length > 0 ? (((clase === 'PRIMERA' ? outboundFlight.precioPrimera ?? outboundFlight.precio : outboundFlight.precioEconomica ?? outboundFlight.precio) + (tipoTrayecto === 'COMPLETO' && vueloRegreso ? Number(vueloRegreso.precio) : 0)) * viajeros.length).toLocaleString('es-CO') : '0'}</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t pt-3 text-sm text-muted-foreground"><span>Ida: COP {(clase === 'PRIMERA' ? outboundFlight.precioPrimera ?? outboundFlight.precio : outboundFlight.precioEconomica ?? outboundFlight.precio).toLocaleString('es-CO')} por viajero</span>{tipoTrayecto === 'COMPLETO' && <span>Regreso: {vueloRegreso ? `COP ${Number(vueloRegreso.precio).toLocaleString('es-CO')} por viajero` : 'pendiente de selección'}</span>}<span>{viajeros.length} {viajeros.length === 1 ? 'viajero' : 'viajeros'}</span></div>
      </section>

      {resultado && !resultado.success && <AlertaFormulario tipo="error">{resultado.message}</AlertaFormulario>}
      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
        <Button type="submit" disabled={pendiente || (tipoTrayecto === 'COMPLETO' && !vueloRegreso)}>{pendiente ? 'Procesando…' : 'Confirmar reserva'}</Button>
      </div>
      </section>
    </form>

    <AlertDialog open={Boolean(alertaCritica)} onOpenChange={(open) => { if (!open) setAlertaCritica('') }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revisa quiénes viajan</AlertDialogTitle>
          <AlertDialogDescription>{alertaCritica}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={() => setAlertaCritica('')}>Entendido</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
}
