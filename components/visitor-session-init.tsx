'use client'

import { useEffect } from 'react'

export function VisitorSessionInit() {
  useEffect(() => { void fetch('/api/session/visitante', { method: 'POST', keepalive: true }).catch(() => {}) }, [])
  return null
}
