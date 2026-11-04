'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { logout } from '@/lib/auth-client'

export function InvalidSessionGuard({ invalid }: { invalid: boolean }) {
  const pathname = usePathname()

  useEffect(() => {
    if (!invalid) return
    void logout().catch((error) => {
      console.warn('No se pudo limpiar la sesión inválida en el servidor:', error)
    }).finally(() => {
      if (pathname !== '/iniciar-sesion') window.location.replace('/iniciar-sesion')
    })
  }, [invalid, pathname])

  return null
}
