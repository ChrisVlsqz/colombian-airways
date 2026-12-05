'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { buscarTiquetesCheckinVisitante, confirmarCheckinVisitante, solicitarOtpCheckinVisitante, type ResultadoTiqueteCheckinVisitante } from '@/app/actions/reservas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageShell, Panel } from '@/components/page-shell'

type VisitanteTicket = ResultadoTiqueteCheckinVisitante

export function CheckinVisitanteForm() {
  const router = useRouter()
  const [codigoReserva, setCodigoReserva] = useState('')
  const [documento, setDocumento] = useState('')
  const [tiquetes, setTiquetes] = useState<VisitanteTicket[]>([])
  const [ticketSeleccionado, setTicketSeleccionado] = useState<number | null>(null)
  const [ticketOtpEnviando, setTicketOtpEnviando] = useState<number | null>(null)
  const [challenge, setChallenge] = useState('')
  const [correoEnmascarado, setCorreoEnmascarado] = useState('')
  const [codigoOtp, setCodigoOtp] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [pasabordoUrl, setPasabordoUrl] = useState('')
  const [isSearching, startSearch] = useTransition()
  const [isSendingOtp, startSendOtp] = useTransition()
  const [isConfirming, startConfirm] = useTransition()
  const pending = isSearching || isSendingOtp || isConfirming

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMensaje('')
    setTiquetes([])
    setTicketSeleccionado(null)
    setChallenge('')
    setPasabordoUrl('')
    startSearch(async () => {
      const result = await buscarTiquetesCheckinVisitante(codigoReserva, documento)
      if (!result.success) {
        setMensaje(result.message)
        return
      }
      setTiquetes(result.tiquetes)
      if (result.tiquetes.length === 1 && result.tiquetes[0].eligible) setTicketSeleccionado(result.tiquetes[0].id)
      if (!result.tiquetes.some((ticket) => ticket.eligible)) setMensaje('No hay tiquetes habilitados para check-in en esta reserva.')
    })
  }

  function enviarOtp(ticket: VisitanteTicket) {
    setMensaje('')
    startSendOtp(async () => {
      setTicketOtpEnviando(ticket.id)
      try {
        const result = await solicitarOtpCheckinVisitante(codigoReserva, documento, ticket.id)
        if ('requiereLogin' in result && result.requiereLogin) {
          router.push('/iniciar-sesion?checkinTitular=1')
          return
        }
        if (!result.success) {
          setMensaje(result.message)
          return
        }
        setChallenge(result.challenge)
        setCorreoEnmascarado(result.correoEnmascarado)
        setTicketSeleccionado(ticket.id)
        setCodigoOtp('')
        setMensaje(result.message)
      } catch {
        setMensaje('No fue posible enviar el código de verificación. Inténtalo de nuevo en un momento.')
      } finally {
        setTicketOtpEnviando(null)
      }
    })
  }

  function confirmar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!challenge) return
    setMensaje('')
    startConfirm(async () => {
      const result = await confirmarCheckinVisitante(challenge, codigoOtp)
      if (!result.success) {
        setMensaje(result.message)
        return
      }
      setMensaje(result.message)
      setPasabordoUrl(result.pasabordo.url)
      setTiquetes((current) => current.map((ticket) => ticket.id === ticketSeleccionado
        ? { ...ticket, eligible: false, message: 'El check-in para este tiquete ya fue realizado previamente.' }
        : ticket))
      setChallenge('')
    })
  }

  return <PageShell titulo="Check-in" descripcion="Consulta el tiquete con el código de reserva y el documento del pasajero. Verificaremos su identidad por correo antes de completar el check-in." ancho="max-w-3xl">
    <Panel className="space-y-6">
      <div>
        <h2 className="font-semibold">Buscar tiquete</h2>
        <p className="mt-1 text-sm text-muted-foreground">El código de reserva y el documento deben corresponder al mismo pasajero.</p>
      </div>

      <form onSubmit={buscar} className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">Código de reserva
          <Input value={codigoReserva} onChange={(event) => setCodigoReserva(event.target.value)} autoComplete="off" autoCapitalize="characters" maxLength={60} placeholder="SGTA-CMP-…" required />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">Número de identificación del pasajero
          <Input value={documento} onChange={(event) => setDocumento(event.target.value)} autoComplete="off" maxLength={40} placeholder="DNI o cédula" required />
        </label>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>{isSearching ? 'Buscando…' : 'Buscar tiquete'}</Button>
        </div>
      </form>

      {mensaje && <p role="status" aria-live="polite" className="rounded-lg border bg-muted/50 p-3 text-sm">{mensaje}</p>}

      {tiquetes.length > 0 && !pasabordoUrl && <section className="space-y-3 border-t pt-5">
        <h3 className="font-semibold">Tiquetes encontrados</h3>
        {tiquetes.map((ticket) => <article key={ticket.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium">Vuelo {ticket.flight}: {ticket.origin} → {ticket.destination}</p>
            <p className="text-sm text-muted-foreground">Salida {ticket.departure} · {ticket.className === 'PRIMERA' ? 'Primera clase' : 'Económica'} · silla {ticket.seat}</p>
            {ticket.message && <p className="mt-1 text-sm text-muted-foreground">{ticket.message}</p>}
          </div>
          {ticket.eligible && <Button type="button" disabled={pending} variant={ticketSeleccionado === ticket.id ? 'default' : 'outline'} onClick={() => enviarOtp(ticket)}>
            {isSendingOtp && ticketOtpEnviando === ticket.id ? 'Enviando código…' : 'Verificar y hacer check-in'}
          </Button>}
        </article>)}
      </section>}

      {challenge && <form onSubmit={confirmar} className="space-y-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
        <div>
          <h3 className="font-semibold">Verifica tu correo</h3>
          <p className="mt-1 text-sm text-muted-foreground">Enviamos un código de verificación al correo <span className="font-medium text-foreground">{correoEnmascarado}</span>. El código vence en 15 minutos.</p>
        </div>
        <label className="flex max-w-xs flex-col gap-1.5 text-sm font-medium">Código de seis dígitos
          <Input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} value={codigoOtp} onChange={(event) => setCodigoOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" required />
        </label>
        <Button type="submit" disabled={pending || codigoOtp.length !== 6}>{isConfirming ? 'Confirmando…' : 'Confirmar check-in'}</Button>
      </form>}

      {pasabordoUrl && <div className="rounded-lg border border-green-700/30 bg-green-700/5 p-5">
        <h3 className="font-semibold">Tu check-in está confirmado</h3>
        <p className="mt-1 text-sm text-muted-foreground">También enviamos el pasabordo PDF al correo registrado del pasajero.</p>
        <a href={pasabordoUrl} className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80">Descargar pasabordo PDF</a>
      </div>}
    </Panel>
  </PageShell>
}
