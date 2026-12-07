'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function BorradorReservaLink({ userId }: { userId: string }) {
  const [vueloId, setVueloId] = useState<number | null>(null)
  const key = `sgta-reserva-borrador:${userId}`

  useEffect(() => {
    setVueloId(null)
    try {
      const raw = sessionStorage.getItem(key)
      if (!raw) return
      const draft = JSON.parse(raw) as { vueloId?: number; viajeros?: unknown[] }
      if (Number.isSafeInteger(draft.vueloId) && Array.isArray(draft.viajeros) && draft.viajeros.length) setVueloId(draft.vueloId!)
    } catch { sessionStorage.removeItem(key) }
  }, [key])
  if (!vueloId) return null
  return <div className="mb-5 rounded-xl border border-primary/30 bg-primary/[0.04] p-4"><h2 className="font-semibold">Tienes una reserva sin terminar</h2><p className="mt-1 text-sm text-muted-foreground">Este borrador solo está disponible en tu sesión y puedes continuar donde lo dejaste.</p><div className="mt-3 flex flex-wrap gap-2"><Link href={`/reservar/${vueloId}`} className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Reanudar reserva</Link><Button type="button" size="sm" variant="outline" onClick={() => { sessionStorage.removeItem(key); setVueloId(null) }}>Cancelar borrador</Button></div></div>
}
