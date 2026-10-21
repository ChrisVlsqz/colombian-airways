'use client'

import { useActionState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { AlertaFormulario } from '@/components/form-field'
import { enviarMensajeCliente, responderMensaje } from '@/app/actions/mensajes'
import type { EstadoFormulario } from '@/lib/validacion'

export function MensajeForm({ clienteId }: { clienteId?: string }) {
  const accionServidor = clienteId ? responderMensaje : enviarMensajeCliente
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(accionServidor, {})
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => { if (estado.ok) ref.current?.reset() }, [estado.ok])
  return <form ref={ref} action={accion} className="flex flex-col gap-3">
    {clienteId && <input type="hidden" name="clienteId" value={clienteId}/>}
    {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
    <Textarea name="texto" required maxLength={2000} defaultValue={estado.valores?.texto} placeholder="Escribe tu mensaje…" aria-invalid={!!estado.errores?.texto}/>
    {estado.errores?.texto && <p className="text-sm text-destructive">{estado.errores.texto}</p>}
    <Button type="submit" disabled={pendiente} className="self-start">{pendiente ? 'Enviando…' : 'Enviar mensaje'}</Button>
  </form>
}
