'use client'

import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function AdminNoticiasTabs({ publicaciones, crear }: { publicaciones: ReactNode; crear: ReactNode }) {
  const [activa, setActiva] = useState<'publicadas' | 'crear'>('publicadas')
  return <div>
    <div role="tablist" aria-label="Administración de noticias" className="mb-5 flex flex-wrap gap-2 border-b">
      <button type="button" role="tab" aria-selected={activa === 'publicadas'} onClick={() => setActiva('publicadas')} className={cn('border-b-2 px-4 py-3 text-sm font-medium', activa === 'publicadas' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Gestión y Anuncios</button>
      <button type="button" role="tab" aria-selected={activa === 'crear'} onClick={() => setActiva('crear')} className={cn('border-b-2 px-4 py-3 text-sm font-medium', activa === 'crear' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Crear Noticia Manual</button>
    </div>
    <section role="tabpanel" hidden={activa !== 'publicadas'}>{publicaciones}</section>
    <section role="tabpanel" hidden={activa !== 'crear'}>{crear}</section>
  </div>
}
