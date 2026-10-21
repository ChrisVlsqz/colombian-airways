'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { cambiarSuscripcion } from '@/app/actions/suscripcion'

export function SuscripcionControl({ activa }: { activa: boolean }) {
  const [pendiente, startTransition] = useTransition()
  const [mensaje, setMensaje] = useState('')
  const router = useRouter()
  return <div className="flex flex-wrap items-center gap-3">
    <span className="text-sm">Estado: <strong>{activa ? 'Suscrito' : 'No suscrito'}</strong></span>
    <Button variant={activa ? 'outline' : 'default'} disabled={pendiente} onClick={() => {
      if (activa && !window.confirm('¿Quieres cancelar tu suscripción a noticias?')) return
      startTransition(async () => { const r = await cambiarSuscripcion(!activa); setMensaje(r.mensaje); if (r.ok) router.refresh() })
    }}>{pendiente ? 'Guardando…' : activa ? 'Cancelar suscripción' : 'Suscribirme'}</Button>
    {mensaje && <span role="status" className="text-sm">{mensaje}</span>}
  </div>
}
