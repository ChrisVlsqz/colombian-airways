'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/page-shell'

type Destino = { idCiudad: number; nombre: string; pais: string; imagenUrl: string | null }

export function DestinosManager({ destinos }: { destinos: Destino[] }) {
  const router = useRouter()
  const [cargando, setCargando] = useState<number | null>(null)
  const refs = useRef<Record<number, HTMLInputElement | null>>({})
  async function seleccionar(idCiudad: number, archivo?: File) {
    if (!archivo) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size < 1 || archivo.size > 5 * 1024 * 1024) {
      toast.error('Selecciona JPG, PNG o WEBP de máximo 5 MB.')
      if (refs.current[idCiudad]) refs.current[idCiudad]!.value = ''
      return
    }
    const form = new FormData(); form.set('idCiudad', String(idCiudad)); form.set('imagen', archivo)
    setCargando(idCiudad)
    try {
      const response = await fetch('/api/admin/configuracion/destinos/imagen', { method: 'POST', body: form })
      const result = await response.json() as { success: boolean; message?: string }
      if (!response.ok || !result.success) throw new Error(result.message ?? 'No fue posible guardar la imagen.')
      toast.success(result.message ?? 'Imagen del destino actualizada.')
      router.refresh()
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar la imagen.') }
    finally { setCargando(null); if (refs.current[idCiudad]) refs.current[idCiudad]!.value = '' }
  }

  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{destinos.map((city) => <Panel key={city.idCiudad} className="flex flex-col gap-3 p-4">
    <div><h2 className="font-semibold">{city.nombre}</h2><p className="text-sm text-muted-foreground">{city.pais}</p></div>
    <div className="flex min-h-40 items-center justify-center overflow-hidden rounded-lg bg-muted/50">{city.imagenUrl ? <img src={city.imagenUrl} alt={`Destino ${city.nombre}`} className="h-auto max-h-64 w-full object-contain"/> : <p className="px-4 text-center text-sm text-muted-foreground">Sin imagen configurada</p>}</div>
    <input ref={(node) => { refs.current[city.idCiudad] = node }} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Seleccionar imagen para ${city.nombre}`} onChange={(event) => seleccionar(city.idCiudad, event.target.files?.[0])}/>
    <Button type="button" variant="outline" disabled={cargando !== null} onClick={() => refs.current[city.idCiudad]?.click()}>{cargando === city.idCiudad ? 'Subiendo imagen…' : city.imagenUrl ? 'Reemplazar imagen' : 'Subir imagen'}</Button>
  </Panel>)}</div>
}
