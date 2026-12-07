'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Campo } from '@/components/form-field'
import { AlertaFormulario } from '@/components/form-field'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { aplicarPromocion, cancelarVuelo, desactivarPromocion, editarVuelo, programarVuelo, type ResultadoVuelos } from '@/app/actions/vuelos'
import { convertirHoraLocalAInstante, convertirInstanteAHoraLocal, type CiudadRuta } from '@/lib/vuelos'
import { estimarDuracionVueloMinutos, formatearDuracionEstimada } from '@/lib/vuelos/estimacion-duracion'
import { formatDateTime, useTimeFormat } from '@/components/time-format-provider'

type VueloInicial = {
  idVuelo: number
  tipo: string
  fechaSalida: string
  horaSalida: string
  idCiudadOrigen: number
  idCiudadDestino: number
  duracionMinutos: number
  costoEconomica: string
  costoPrimera: string
  sentido?: 'IDA' | 'REGRESO'
}

function useEnvioVuelo(action: (data: FormData) => Promise<ResultadoVuelos>) {
  const [resultado, setResultado] = useState<ResultadoVuelos | null>(null)
  const [pendiente, setPendiente] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  async function enviar(form: HTMLFormElement) {
    if (pendiente) return
    const data = new FormData(form)
    setPendiente(true)
    setResultado(null)
    try {
      const result = await action(data)
      setResultado(result)
      if (result.success) {
        toast.success(result.message)
        if (!form.querySelector('input[name="idVuelo"]')) form.reset()
      } else toast.error(result.message)
    } catch {
      const result = { success: false, message: 'No fue posible completar la operación.' }
      setResultado(result)
      toast.error(result.message)
    } finally {
      setPendiente(false)
    }
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await enviar(event.currentTarget)
  }
  return { formRef, handleSubmit, enviar, resultado, pendiente }
}

type PreviewState = { fecha: string; hora: string; origen: string; destino: string }

function VistaPreviaVuelo({ ciudades, valores }: { ciudades: CiudadRuta[]; valores: PreviewState }) {
  const { format } = useTimeFormat()
  const origen = ciudades.find((c) => c.idCiudad === Number(valores.origen))
  const destino = ciudades.find((c) => c.idCiudad === Number(valores.destino))
  let duracion = 0
  try { if (origen && destino && origen.idCiudad !== destino.idCiudad) duracion = estimarDuracionVueloMinutos(origen.nombre, destino.nombre) } catch { /* El catálogo de rutas debe estar completo para habilitar la previsualización. */ }
  let salida: Date | null = null
  let llegada: Date | null = null
  try {
    if (origen && destino && valores.fecha && valores.hora && Number.isInteger(duracion) && duracion > 0) {
      salida = convertirHoraLocalAInstante(`${valores.fecha}T${valores.hora}`, origen.zonaHoraria)
      llegada = new Date(salida.getTime() + duracion * 60_000)
    }
  } catch { /* La vista previa espera una combinación de fecha/hora válida. */ }
  const horaLocal = (instante: Date | null, zona: string) => instante ? formatDateTime(...convertirInstanteAHoraLocal(instante, zona).split('T') as [string, string], format) : '—'
  return <aside aria-live="polite" className="rounded-xl border border-primary/15 bg-primary/[0.03] p-4 md:col-span-2">
    <h3 className="font-semibold">Previsualización de horarios</h3>
    {origen && destino && duracion > 0 && salida && llegada ? <div className="mt-3 grid gap-4 sm:grid-cols-2">
      <p className="font-medium sm:col-span-2">Duración estimada: {formatearDuracionEstimada(duracion)}</p>
      <div><p className="font-medium">Salida</p><p className="text-sm">{origen.nombre} · {origen.zonaHoraria}: {horaLocal(salida, origen.zonaHoraria)}</p><p className="text-sm">En destino ({destino.zonaHoraria}): {horaLocal(salida, destino.zonaHoraria)}</p></div>
      <div><p className="font-medium">Llegada estimada</p><p className="text-sm">En origen ({origen.zonaHoraria}): {horaLocal(llegada, origen.zonaHoraria)}</p><p className="text-sm">En destino ({destino.zonaHoraria}): {horaLocal(llegada, destino.zonaHoraria)}</p></div>
    </div> : <p className="mt-1 text-sm text-muted-foreground">Selecciona dos ciudades distintas, fecha y hora para estimar la duración y los horarios locales.</p>}
  </aside>
}

function CamposProgramacion({ ciudades, initial, soloInternacional = false, preview }: { ciudades: CiudadRuta[]; initial?: VueloInicial; soloInternacional?: boolean; preview: PreviewState }) {
  const tipoInicial = initial?.tipo === 'INTERNACIONAL' || soloInternacional ? 'INTERNACIONAL' : 'NACIONAL'
  const [tipo, setTipo] = useState(tipoInicial)
  const sentidoInicial = initial?.sentido ?? (initial && tipoInicial === 'INTERNACIONAL' && ciudades.find((c) => c.idCiudad === initial.idCiudadOrigen)?.esDestinoInternacional ? 'REGRESO' : 'IDA')
  const [sentido, setSentido] = useState<'IDA' | 'REGRESO'>(sentidoInicial)
  const [origen, setOrigen] = useState(initial?.idCiudadOrigen ?? '')
  const [destino, setDestino] = useState(initial?.idCiudadDestino ?? '')
  const [costoEconomica, setCostoEconomica] = useState(initial?.costoEconomica ?? '')
  const [costoPrimera, setCostoPrimera] = useState(initial?.costoPrimera ?? '')
  // Conserva como manual un precio guardado que no coincide con la regla automática.
  const precioInicialNoAutomatico = Boolean(initial && Math.abs(Number(initial.costoPrimera) - Number(initial.costoEconomica) * 1.5) > 0.01)
  const [primeraManual, setPrimeraManual] = useState(precioInicialNoAutomatico)
  const date = initial?.fechaSalida ?? ''
  const time = initial?.horaSalida.slice(0, 5) ?? ''
  const hubs = (c: CiudadRuta) => c.esOrigenInternacional
  const exterior = (c: CiudadRuta) => c.categoriaConectividad === 'INTERNACIONAL'
  const opcionesOrigen = ciudades.filter((c) => tipo === 'NACIONAL' ? c.pais === 'Colombia' : sentido === 'IDA' ? hubs(c) : exterior(c))
  const opcionesDestino = ciudades.filter((c) => tipo === 'NACIONAL' ? c.pais === 'Colombia' : sentido === 'IDA' ? exterior(c) : hubs(c))
  const ciudadOrigen = ciudades.find((c) => c.idCiudad === Number(origen))
  const ciudadDestino = ciudades.find((c) => c.idCiudad === Number(destino))
  let duracionCalculada = 0
  try { if (ciudadOrigen && ciudadDestino && ciudadOrigen.idCiudad !== ciudadDestino.idCiudad) duracionCalculada = estimarDuracionVueloMinutos(ciudadOrigen.nombre, ciudadDestino.nombre) } catch { /* La selección no tiene todavía un par de coordenadas válido. */ }

  return <div className="grid gap-4 md:grid-cols-2">
    <label className="flex flex-col gap-1.5 text-sm font-medium">Tipo de vuelo
      <select name="tipo" value={tipo} disabled={soloInternacional} onChange={(e) => { setTipo(e.target.value); setOrigen(''); setDestino('') }} className="h-10 rounded-md border bg-background px-3">
        {!soloInternacional && <option value="NACIONAL">Nacional</option>}
        <option value="INTERNACIONAL">Internacional</option>
      </select>
      {soloInternacional && <input type="hidden" name="tipo" value="INTERNACIONAL" />}
    </label>
    {tipo === 'INTERNACIONAL' && <label className="flex flex-col gap-1.5 text-sm font-medium">Sentido del vuelo <select name="sentido" required value={sentido} onChange={(e) => { setSentido(e.target.value as 'IDA' | 'REGRESO'); setOrigen(''); setDestino('') }} className="h-10 rounded-md border bg-background px-3"><option value="IDA">Colombia → Extranjero</option><option value="REGRESO">Extranjero → Colombia</option></select></label>}
    <label className="flex flex-col gap-1.5 text-sm font-medium">Ciudad de origen
      <select name="idCiudadOrigen" value={origen} onChange={(e) => setOrigen(e.target.value ? Number(e.target.value) : '')} required className="h-10 rounded-md border bg-background px-3">
        <option value="">Selecciona origen</option>{opcionesOrigen.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}
      </select>
    </label>
    <label className="flex flex-col gap-1.5 text-sm font-medium">Ciudad de destino
      <select name="idCiudadDestino" value={destino} onChange={(e) => setDestino(e.target.value ? Number(e.target.value) : '')} required className="h-10 rounded-md border bg-background px-3">
        <option value="">Selecciona destino</option>{opcionesDestino.map((c) => <option key={c.idCiudad} value={c.idCiudad}>{c.nombre} · {c.pais}</option>)}
      </select>
    </label>
    <Campo etiqueta="Fecha de salida (hora local del origen)" name="fechaSalida" type="date" required defaultValue={date} min={new Date().toISOString().slice(0, 10)} />
    <Campo etiqueta="Hora de salida" name="horaSalida" type="time" required defaultValue={time} />
    <div className="flex flex-col justify-center gap-1 rounded-md border bg-muted/30 px-3 py-2 text-sm" aria-live="polite"><span className="font-medium">Duración estimada del vuelo</span><span className="text-muted-foreground">{duracionCalculada ? formatearDuracionEstimada(duracionCalculada) : 'Se calcula al seleccionar origen y destino.'}</span><span className="text-xs text-muted-foreground">Estimación geográfica a 800 km/h más 20 minutos de maniobras.</span></div>
    <Campo etiqueta="Costo clase económica (COP)" name="costoEconomica" type="number" min="1" step="0.01" required value={costoEconomica} onChange={(event) => { const value = event.target.value; setCostoEconomica(value); if (!primeraManual) setCostoPrimera(value ? String(Number(value) * 1.5) : '') }} />
    <div className="flex flex-col gap-2">
      <Campo etiqueta="Costo primera clase (COP)" name="costoPrimera" type="number" min="1" step="0.01" required value={costoPrimera} onChange={(event) => { setCostoPrimera(event.target.value); setPrimeraManual(true) }} ayuda={!primeraManual ? 'Se calcula como 1,5 veces la tarifa económica hasta que lo modifiques.' : 'Tarifa manual. Puedes volver al cálculo automático.'} />
      {primeraManual && <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={() => { setPrimeraManual(false); setCostoPrimera(costoEconomica ? String(Number(costoEconomica) * 1.5) : '') }}>Restablecer cálculo automático</Button>}
    </div>
    <VistaPreviaVuelo ciudades={ciudades} valores={preview} />
  </div>
}

export function ProgramarVueloForm({ ciudades, initial }: { ciudades: CiudadRuta[]; initial?: VueloInicial }) {
  const action = initial ? editarVuelo : programarVuelo
  const { formRef, handleSubmit, resultado, pendiente } = useEnvioVuelo(action)
  const [preview, setPreview] = useState<PreviewState>({ fecha: initial?.fechaSalida ?? '', hora: initial?.horaSalida.slice(0, 5) ?? '', origen: initial ? String(initial.idCiudadOrigen) : '', destino: initial ? String(initial.idCiudadDestino) : '' })
  return <form ref={formRef} onSubmit={handleSubmit} onChange={(event) => { const data = new FormData(event.currentTarget); setPreview({ fecha: String(data.get('fechaSalida') ?? ''), hora: String(data.get('horaSalida') ?? ''), origen: String(data.get('idCiudadOrigen') ?? ''), destino: String(data.get('idCiudadDestino') ?? '') }) }} className="flex flex-col gap-5" noValidate>
    {initial && <input type="hidden" name="idVuelo" value={initial.idVuelo} />}
    <CamposProgramacion ciudades={ciudades} initial={initial} preview={preview} />
    {resultado && <AlertaFormulario tipo={resultado.success ? 'exito' : 'error'}>{resultado.message}</AlertaFormulario>}
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : initial ? 'Guardar cambios' : 'Programar vuelo'}</Button>
  </form>
}

export function PromocionForm({ idVuelo, preciosBase, clases, maxVigencia, fechaSalida, horaSalida }: { idVuelo: number; preciosBase: { CLASE_ECONOMICA: string; PRIMERA_CLASE: string }; clases: { valor: string; nombre: string; disponibles: number }[]; maxVigencia: string; fechaSalida: string; horaSalida: string }) {
  const { formRef, handleSubmit, resultado, pendiente } = useEnvioVuelo(aplicarPromocion)
  const [clase, setClase] = useState<'PRIMERA_CLASE' | 'CLASE_ECONOMICA'>((clases[0]?.valor as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA') ?? 'CLASE_ECONOMICA')
  const [descuento, setDescuento] = useState('')
  const precioBase = Number(preciosBase[clase])
  const descuentoNumero = Number(descuento)
  const precioFinal = descuento && Number.isFinite(descuentoNumero) && descuentoNumero > 0 && descuentoNumero < precioBase ? precioBase - descuentoNumero : null
  return <form ref={formRef} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 rounded-lg border p-4">
    <h3 className="font-semibold">Aplicar promoción</h3>
    <input type="hidden" name="idVuelo" value={idVuelo} />
    <p className="rounded-md bg-muted/50 p-3 text-sm">Salida del vuelo: <strong>{fechaSalida} · {horaSalida.slice(0,5)}</strong></p>
    <label className="flex flex-col gap-1 text-sm">Clase
      <select name="tipoClase" required value={clase} onChange={(event) => setClase(event.target.value as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA')} className="h-10 rounded-md border bg-background px-3">{clases.map((c) => <option key={c.valor} value={c.valor}>{c.nombre} · {c.disponibles} disponibles</option>)}</select>
    </label>
    <label className="flex flex-col gap-1 text-sm">Descuento por tiquete (COP)<input name="valorPromocional" type="number" min="1" max={Math.max(0, precioBase - 1)} step="1" required value={descuento} onChange={(event) => setDescuento(event.target.value)} className="h-10 rounded-md border bg-background px-3"/><span className="text-xs text-muted-foreground">Precio actual: COP {precioBase.toLocaleString('es-CO')}</span></label>
    <p aria-live="polite" className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">Precio final con promoción: <strong>{precioFinal === null ? 'Ingresa un descuento menor al precio actual.' : `COP ${precioFinal.toLocaleString('es-CO')}`}</strong></p>
    <Campo etiqueta="Número de cupos" name="cuposCubiertos" type="number" min="1" step="1" required />
    <Campo etiqueta="Vigente hasta (hora de Bogotá)" name="vigenteHasta" type="datetime-local" max={maxVigencia} required />
    {resultado && <AlertaFormulario tipo={resultado.success ? 'exito' : 'error'}>{resultado.message}</AlertaFormulario>}
    <Button type="submit" variant="outline" disabled={pendiente}>{pendiente ? 'Aplicando…' : 'Publicar promoción'}</Button>
  </form>
}

export function CancelarPromocionForm({ idVuelo, idPromocion }: { idVuelo: number; idPromocion: number }) {
  const router = useRouter()
  const { formRef, enviar, resultado, pendiente } = useEnvioVuelo(desactivarPromocion)
  const [confirmar, setConfirmar] = useState(false)
  return <form ref={formRef} onSubmit={(event) => { event.preventDefault(); setConfirmar(true) }} className="space-y-3">
    <input type="hidden" name="idVuelo" value={idVuelo} />
    <input type="hidden" name="idPromocion" value={idPromocion} />
    <Button type="submit" variant="destructive" disabled={pendiente}>{pendiente ? 'Desactivando…' : 'Desactivar / Cancelar promoción'}</Button>
    {resultado && <AlertaFormulario tipo={resultado.success ? 'exito' : 'error'}>{resultado.message}</AlertaFormulario>}
    <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia><TriangleAlert className="text-amber-600" /></AlertDialogMedia>
          <AlertDialogTitle>¿Desactivar esta promoción?</AlertDialogTitle>
          <AlertDialogDescription>Los cupos aún libres volverán a ofrecerse con la tarifa base. Los tiquetes que ya se emitieron conservarán su valor pagado.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendiente}>Volver</AlertDialogCancel>
          <AlertDialogAction disabled={pendiente} onClick={async (event) => {
            event.preventDefault()
            setConfirmar(false)
            if (formRef.current) await enviar(formRef.current)
            router.refresh()
          }}>{pendiente ? 'Desactivando…' : 'Confirmar desactivación'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </form>
}

export function CancelarVueloForm({ idVuelo, codigo }: { idVuelo: number; codigo: string }) {
  const { formRef, enviar, resultado, pendiente } = useEnvioVuelo(cancelarVuelo)
  const [confirmar, setConfirmar] = useState(false)
  return <form ref={formRef} onSubmit={(event) => { event.preventDefault(); setConfirmar(true) }} className="flex flex-col gap-2">
    <input type="hidden" name="idVuelo" value={idVuelo} />
    <Button type="submit" variant="destructive" size="sm" disabled={pendiente}>{pendiente ? 'Cancelando…' : 'Cancelar vuelo'}</Button>
    {resultado && <AlertaFormulario tipo={resultado.success ? 'exito' : 'error'}>{resultado.message}</AlertaFormulario>}
    <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia><TriangleAlert className="text-amber-600" /></AlertDialogMedia>
          <AlertDialogTitle>¿Cancelar el vuelo {codigo}?</AlertDialogTitle>
          <AlertDialogDescription>El vuelo dejará de aparecer como programado y se publicará un aviso de cancelación.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendiente}>Volver</AlertDialogCancel>
          <AlertDialogAction disabled={pendiente} onClick={async (event) => { event.preventDefault(); setConfirmar(false); if (formRef.current) await enviar(formRef.current) }}>{pendiente ? 'Cancelando…' : 'Confirmar cancelación'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </form>
}
