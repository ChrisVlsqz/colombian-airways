'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { crearReserva } from '@/app/actions/reservas'
import { AlertaFormulario } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import { Campo } from '@/components/form-field'
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import type { OperacionInput } from '@/lib/reservas/reglas'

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
  returnOptions,
  datosCliente,
  operacionInicial,
  puedeAutocompletar = false,
}: {
  vueloId: number
  vueloIds?: number[]
  promoId?: number
  claseInicial: 'ECONOMICA' | 'PRIMERA'
  vuelo: string
  returnOptions: { id: number; label: string }[]
  datosCliente: Viajero
  operacionInicial?: OperacionInput
  puedeAutocompletar?: boolean
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const perfilViajeroAnterior = useRef<Viajero | null>(null)
  const [viajeros, setViajeros] = useState<Viajero[]>(operacionInicial?.viajeros ?? [{ ...viajeroVacio }])
  const [soyViajero, setSoyViajero] = useState(false)
  const [tipoTrayecto, setTipoTrayecto] = useState<'UNICO' | 'COMPLETO'>(operacionInicial?.tipoTrayecto ?? 'UNICO')
  const [clase, setClase] = useState<'ECONOMICA' | 'PRIMERA'>(operacionInicial?.clase ?? claseInicial)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [pendiente, setPendiente] = useState(false)
  const [alertaCritica, setAlertaCritica] = useState('')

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
    form.set('regresoId', tipoTrayecto === 'COMPLETO' ? String(form.get('regresoId') ?? '') : '')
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

      <section className="space-y-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">Datos de los viajeros</h2>
          <p className="text-sm text-muted-foreground">{vuelo} · Completa la información de cada pasajero.</p>
        </div>
        {puedeAutocompletar && <label className="flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium">
          <input type="checkbox" checked={soyViajero} onChange={(event) => cambiarAutocompletado(event.target.checked)} />
          Yo soy uno de los viajeros
        </label>}
      </section>

      <fieldset className="space-y-3 rounded-xl border p-4">
        <legend className="px-1 text-sm font-semibold">Trayecto y clase</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">Trayecto
            <select value={tipoTrayecto} onChange={(event) => setTipoTrayecto(event.target.value as 'UNICO' | 'COMPLETO')} className="h-10 rounded-md border bg-background px-3">
              <option value="UNICO">Solo ida</option>
              {returnOptions.length > 0 && <option value="COMPLETO">Ida y regreso</option>}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">Clase
            <select value={clase} onChange={(event) => setClase(event.target.value as 'ECONOMICA' | 'PRIMERA')} className="h-10 rounded-md border bg-background px-3">
              <option value="ECONOMICA">Económica</option>
              <option value="PRIMERA">Primera clase</option>
            </select>
          </label>
        </div>
        {tipoTrayecto === 'COMPLETO' && <label className="flex flex-col gap-1.5 text-sm font-medium">Vuelo de regreso
          <select name="regresoId" required defaultValue={operacionInicial?.regresoId ? String(operacionInicial.regresoId) : ''} className="h-10 rounded-md border bg-background px-3">
            <option value="">Selecciona el vuelo de regreso</option>
            {returnOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </label>}
      </fieldset>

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

      {resultado && !resultado.success && <AlertaFormulario tipo="error">{resultado.message}</AlertaFormulario>}
      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
        <Button type="submit" disabled={pendiente}>{pendiente ? 'Procesando…' : 'Confirmar reserva'}</Button>
      </div>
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
