'use client'

import { useRef, useState, type FormEvent } from 'react'
import { ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { crearNoticiaManual, cambiarEstadoNoticia, type ResultadoNoticia } from '@/app/actions/noticias'
import { Button } from '@/components/ui/button'

export function AdminNoticiaForm() {
  const [imagen, setImagen] = useState('')
  const [vista, setVista] = useState('')
  const [cargandoImagen, setCargandoImagen] = useState(false)
  const [pendiente, setPendiente] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [errorImagen, setErrorImagen] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  async function cargarImagen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setErrorImagen('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setErrorImagen('Usa un archivo JPG, PNG o WEBP de máximo 5 MB.')
      event.target.value = ''
      return
    }
    setCargandoImagen(true)
    try {
      const data = new FormData(); data.append('imagen', file); data.append('categoria', 'noticias')
      const response = await fetch('/api/admin/vuelos/imagen', { method: 'POST', body: data })
      const result = await response.json() as { success: boolean; path?: string; message?: string }
      if (!response.ok || !result.success || !result.path) throw new Error(result.message || 'No se pudo cargar la imagen.')
      setImagen(result.path); setVista(result.path)
    } catch (error) { setErrorImagen(error instanceof Error ? error.message : 'No se pudo cargar la imagen.') }
    finally { setCargandoImagen(false) }
  }
  async function publicar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPendiente(true); setMensaje('')
    try {
      const result = await crearNoticiaManual(new FormData(event.currentTarget))
      setMensaje(result.message)
      if (!result.success) toast.error(result.message)
      else { toast.success(result.message); formRef.current?.reset(); setImagen(''); setVista('') }
    } catch { setMensaje('No fue posible publicar la noticia.'); toast.error('No fue posible publicar la noticia.') }
    finally { setPendiente(false) }
  }
  return <form ref={formRef} onSubmit={publicar} className="flex flex-col gap-4" noValidate>
    <label className="flex flex-col gap-1 text-sm font-medium">Título<input name="titulo" maxLength={140} minLength={5} required className="h-10 rounded-md border bg-background px-3" /></label>
    <label className="flex flex-col gap-1 text-sm font-medium">Contenido<textarea name="contenido" minLength={20} maxLength={5000} required rows={5} className="rounded-md border bg-background px-3 py-2" /></label>
    <div className="space-y-2"><label htmlFor="imagen-noticia" className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium"><ImagePlus className="size-4" />{cargandoImagen ? 'Subiendo…' : 'Imagen alusiva (opcional)'}</label><input id="imagen-noticia" type="file" accept="image/jpeg,image/png,image/webp" onChange={cargarImagen} disabled={cargandoImagen} className="sr-only" />{vista && <div className="flex items-center gap-3"><img src={vista} alt="Vista previa de la noticia" className="h-24 w-40 rounded-lg object-cover"/><Button type="button" variant="ghost" onClick={() => { setImagen(''); setVista('') }}>Quitar imagen</Button></div>}<input type="hidden" name="imagen" value={imagen}/>{errorImagen && <p role="alert" className="text-sm text-destructive">{errorImagen}</p>}<p className="text-xs text-muted-foreground">JPG, PNG o WEBP. Máximo 5 MB.</p></div>
    {mensaje && <p role="status" className="text-sm">{mensaje}</p>}<Button type="submit" disabled={pendiente || cargandoImagen}>{pendiente ? 'Publicando…' : 'Publicar noticia'}</Button>
  </form>
}

export function CambiarEstadoNoticiaButton({ id, activa }: { id: number; activa: boolean }) {
  const [pendiente, setPendiente] = useState(false)
  const [mensaje, setMensaje] = useState<ResultadoNoticia | null>(null)
  async function cambiar() {
    setPendiente(true)
    try {
      const result = await cambiarEstadoNoticia(id, !activa)
      setMensaje(result)
      if (result.success) { toast.success(result.message); window.location.reload() }
      else toast.error(result.message)
    } catch { toast.error('No fue posible actualizar la noticia.') }
    finally { setPendiente(false) }
  }
  return <div className="flex items-center gap-2"><Button size="sm" variant={activa ? 'outline' : 'default'} disabled={pendiente} onClick={cambiar}>{pendiente ? 'Guardando…' : activa ? 'Desactivar' : 'Publicar nuevamente'}</Button>{mensaje && !mensaje.success && <span role="alert" className="text-xs text-destructive">{mensaje.message}</span>}</div>
}
