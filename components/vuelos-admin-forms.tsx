'use client'

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Campo } from '@/components/form-field'
import { AlertaFormulario } from '@/components/form-field'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { actualizarImagenVuelo, aplicarPromocion, cancelarVuelo, desactivarPromocion, editarVuelo, programarVuelo, type ResultadoVuelos } from '@/app/actions/vuelos'
import { convertirHoraLocalAInstante, convertirInstanteAHoraLocal, type CiudadRuta } from '@/lib/vuelos'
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
  imagen: string | null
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

function ImagenVuelo({ inicial }: { inicial: string | null }) {
  const [imagen, setImagen] = useState(inicial ?? '')
  const [pendiente, setPendiente] = useState(false)
  const [error, setError] = useState('')
  async function seleccionar(event: ChangeEvent<HTMLInputElement>) {
    const archivo = event.target.files?.[0]
    if (!archivo) return
    setError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      setError('Selecciona un archivo JPG, PNG o WEBP de máximo 5 MB.')
      event.target.value = ''
      return
    }
    setPendiente(true)
    try {
      const body = new FormData()
      body.append('imagen', archivo)
      const response = await fetch('/api/admin/vuelos/imagen', { method: 'POST', body })
      const result = await response.json() as { success: boolean; path?: string; message?: string }
      if (!response.ok || !result.success || !result.path) throw new Error(result.message || 'No fue posible subir la imagen.')
      setImagen(result.path)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No fue posible subir la imagen.')
    } finally { setPendiente(false) }
  }
  return <div className="flex flex-col gap-2 md:col-span-2">
    <label htmlFor="imagen-vuelo" className="flex w-fit cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"><Upload aria-hidden="true" className="size-4" />{pendiente ? 'Subiendo imagen…' : 'Cargar imagen alusiva'}</label>
    <input id="imagen-vuelo" type="file" accept="image/jpeg,image/png,image/webp" onChange={seleccionar} disabled={pendiente} className="sr-only" />
    {imagen && <div className="flex items-center gap-3"><img src={imagen} alt="Vista previa de la imagen del vuelo" className="h-20 w-32 rounded-md object-cover" /><Button type="button" variant="ghost" size="sm" onClick={() => setImagen('')}>Quitar imagen</Button></div>}
    <input type="hidden" name="imagen" value={imagen} />
    <p className="text-xs text-muted-foreground">JPG, PNG o WEBP. Máximo 5 MB.</p>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>
}

export function ImagenVueloIndependiente({ idVuelo, inicial }: { idVuelo: number; inicial: string | null }) {
  const [imagen, setImagen] = useState(inicial ?? '')
  const [pendiente, setPendiente] = useState(false)
  const [mensaje, setMensaje] = useState('')
  async function cargar(event: ChangeEvent<HTMLInputElement>) {
    const archivo = event.target.files?.[0]
    if (!archivo) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) { setMensaje('Selecciona JPG, PNG o WEBP de máximo 5 MB.'); event.target.value = ''; return }
    setPendiente(true); setMensaje('')
    try {
      const body = new FormData(); body.append('imagen', archivo)
      const response = await fetch('/api/admin/vuelos/imagen', { method: 'POST', body })
      const uploaded = await response.json() as { success: boolean; path?: string; message?: string }
      if (!response.ok || !uploaded.success || !uploaded.path) throw new Error(uploaded.message ?? 'No se pudo cargar la imagen.')
      const saved = await actualizarImagenVuelo(idVuelo, uploaded.path)
      if (!saved.success) throw new Error(saved.message)
      setImagen(uploaded.path); setMensaje(saved.message)
    } catch (error) { setMensaje(error instanceof Error ? error.message : 'No se pudo actualizar la imagen.') }
    finally { setPendiente(false); event.target.value = '' }
  }
  return <div className="space-y-2 rounded-md border p-3"><label className="block text-xs font-medium">Actualizar solo imagen<input type="file" accept="image/jpeg,image/png,image/webp" onChange={cargar} disabled={pendiente} className="mt-1 block w-full text-xs" /></label>{imagen && <img src={imagen} alt="Imagen actual del vuelo" className="h-20 w-32 rounded-md object-cover" />}<p aria-live="polite" className="text-xs text-muted-foreground">{pendiente ? 'Guardando imagen…' : mensaje || 'JPG, PNG o WEBP · máximo 5 MB'}</p></div>
}

type PreviewState = { fecha: string; hora: string; duracion: string; origen: string; destino: string }

function VistaPreviaVuelo({ ciudades, valores }: { ciudades: CiudadRuta[]; valores: PreviewState }) {
  const { format } = useTimeFormat()
  const origen = ciudades.find((c) => c.idCiudad === Number(valores.origen))
  const destino = ciudades.find((c) => c.idCiudad === Number(valores.destino))
  const duracion = Number(valores.duracion)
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
    {origen && destino && salida && llegada ? <div className="mt-3 grid gap-4 sm:grid-cols-2">
      <div><p className="font-medium">Salida</p><p className="text-sm">{origen.nombre} · {origen.zonaHoraria}: {horaLocal(salida, origen.zonaHoraria)}</p><p className="text-sm">En destino ({destino.zonaHoraria}): {horaLocal(salida, destino.zonaHoraria)}</p></div>
      <div><p className="font-medium">Llegada estimada</p><p className="text-sm">En origen ({origen.zonaHoraria}): {horaLocal(llegada, origen.zonaHoraria)}</p><p className="text-sm">En destino ({destino.zonaHoraria}): {horaLocal(llegada, destino.zonaHoraria)}</p></div>
    </div> : <p className="mt-1 text-sm text-muted-foreground">Selecciona las ciudades, fecha, hora y duración para calcular los horarios locales.</p>}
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
  const opcionesOrigen = ciudades.filter((c) => tipo === 'NACIONAL' ? c.esCapitalNacional : sentido === 'IDA' ? c.esOrigenInternacional : c.esDestinoInternacional)
  const opcionesDestino = ciudades.filter((c) => tipo === 'NACIONAL' ? c.esCapitalNacional : sentido === 'IDA' ? c.esDestinoInternacional : c.esOrigenInternacional)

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
    <Campo etiqueta="Duración del vuelo (minutos)" name="duracionMinutos" type="number" min="1" max="2880" step="1" required defaultValue={initial?.duracionMinutos} />
    <Campo etiqueta="Costo clase económica (COP)" name="costoEconomica" type="number" min="1" step="0.01" required value={costoEconomica} onChange={(event) => { const value = event.target.value; setCostoEconomica(value); if (!primeraManual) setCostoPrimera(value ? String(Number(value) * 1.5) : '') }} />
    <div className="flex flex-col gap-2">
      <Campo etiqueta="Costo primera clase (COP)" name="costoPrimera" type="number" min="1" step="0.01" required value={costoPrimera} onChange={(event) => { setCostoPrimera(event.target.value); setPrimeraManual(true) }} ayuda={!primeraManual ? 'Se calcula como 1,5 veces la tarifa económica hasta que lo modifiques.' : 'Tarifa manual. Puedes volver al cálculo automático.'} />
      {primeraManual && <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={() => { setPrimeraManual(false); setCostoPrimera(costoEconomica ? String(Number(costoEconomica) * 1.5) : '') }}>Restablecer cálculo automático</Button>}
    </div>
    <ImagenVuelo inicial={initial?.imagen ?? null} />
    <VistaPreviaVuelo ciudades={ciudades} valores={preview} />
  </div>
}

export function ProgramarVueloForm({ ciudades, initial }: { ciudades: CiudadRuta[]; initial?: VueloInicial }) {
  const action = initial ? editarVuelo : programarVuelo
  const { formRef, handleSubmit, resultado, pendiente } = useEnvioVuelo(action)
  const [preview, setPreview] = useState<PreviewState>({ fecha: initial?.fechaSalida ?? '', hora: initial?.horaSalida.slice(0, 5) ?? '', duracion: initial ? String(initial.duracionMinutos) : '', origen: initial ? String(initial.idCiudadOrigen) : '', destino: initial ? String(initial.idCiudadDestino) : '' })
  return <form ref={formRef} onSubmit={handleSubmit} onChange={(event) => { const data = new FormData(event.currentTarget); setPreview({ fecha: String(data.get('fechaSalida') ?? ''), hora: String(data.get('horaSalida') ?? ''), duracion: String(data.get('duracionMinutos') ?? ''), origen: String(data.get('idCiudadOrigen') ?? ''), destino: String(data.get('idCiudadDestino') ?? '') }) }} className="flex flex-col gap-5" noValidate>
    {initial && <input type="hidden" name="idVuelo" value={initial.idVuelo} />}
    <CamposProgramacion ciudades={ciudades} initial={initial} preview={preview} />
    {resultado && <AlertaFormulario tipo={resultado.success ? 'exito' : 'error'}>{resultado.message}</AlertaFormulario>}
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : initial ? 'Guardar cambios' : 'Programar vuelo'}</Button>
  </form>
}

export function PromocionForm({ idVuelo, preciosBase, clases, maxVigencia }: { idVuelo: number; preciosBase: { CLASE_ECONOMICA: string; PRIMERA_CLASE: string }; clases: { valor: string; nombre: string; disponibles: number }[]; maxVigencia: string }) {
  const { formRef, handleSubmit, resultado, pendiente } = useEnvioVuelo(aplicarPromocion)
  const [clase, setClase] = useState<'PRIMERA_CLASE' | 'CLASE_ECONOMICA'>((clases[0]?.valor as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA') ?? 'CLASE_ECONOMICA')
  return <form ref={formRef} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 rounded-lg border p-4" noValidate>
    <h3 className="font-semibold">Aplicar promoción</h3>
    <input type="hidden" name="idVuelo" value={idVuelo} />
    <label className="flex flex-col gap-1 text-sm">Clase
      <select name="tipoClase" required value={clase} onChange={(event) => setClase(event.target.value as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA')} className="h-10 rounded-md border bg-background px-3">{clases.map((c) => <option key={c.valor} value={c.valor}>{c.nombre} · {c.disponibles} disponibles</option>)}</select>
    </label>
    <Campo etiqueta="Tarifa promocional (COP)" name="valorPromocional" type="number" min="1" max={Number(preciosBase[clase === 'PRIMERA_CLASE' ? 'PRIMERA_CLASE' : 'CLASE_ECONOMICA']) - 1} step="100" required />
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
