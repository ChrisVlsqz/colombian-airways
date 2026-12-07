'use client'

import { useEffect } from 'react'
import { limpiarBorradoresReservaCliente } from '@/lib/reservas/borrador-cliente'

export function LimpiarBorradoresAlSalir() {
  useEffect(() => limpiarBorradoresReservaCliente(), [])
  return null
}
