'use client'

import { useEffect, useEffectEvent } from 'react'
import { cerrarSesion } from '@/app/actions/auth'
import { limpiarBorradoresReservaCliente } from '@/lib/reservas/borrador-cliente'

const EVENTOS = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'] as const

/** HU-03: cierra la sesión automáticamente tras el periodo de inactividad configurado. */
export function InactivityWatcher({ minutos }: { minutos: number }) {
  const expirar = useEffectEvent(() => {
    limpiarBorradoresReservaCliente()
    cerrarSesion('inactividad')
  })

  useEffect(() => {
    const limite = minutos * 60 * 1000
    let temporizador = window.setTimeout(expirar, limite)
    const reiniciar = () => {
      window.clearTimeout(temporizador)
      temporizador = window.setTimeout(expirar, limite)
    }
    for (const e of EVENTOS) window.addEventListener(e, reiniciar, { passive: true })
    return () => {
      window.clearTimeout(temporizador)
      for (const e of EVENTOS) window.removeEventListener(e, reiniciar)
    }
  }, [minutos])

  return null
}
