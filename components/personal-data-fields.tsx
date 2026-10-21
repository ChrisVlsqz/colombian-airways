'use client'

import { useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { Campo, Selector } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import { GENEROS, type ErroresCampo } from '@/lib/validacion'

const MAX_BYTES_IMAGEN = 280_000

export function PersonalDataFields({
  valores,
  errores,
  imagenActual,
}: {
  valores?: Record<string, string>
  errores?: ErroresCampo
  imagenActual?: string | null
}) {
  const v = valores ?? {}
  const e = errores ?? {}
  const [imagen, setImagen] = useState<string>('')
  const [quitada, setQuitada] = useState(false)
  const [errorImagen, setErrorImagen] = useState<string>()
  const vista = imagen || (quitada ? null : imagenActual)

  function alSeleccionarImagen(evento: React.ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    setErrorImagen(undefined)
    if (!archivo) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
      setErrorImagen('Formato no válido. Usa JPG, PNG o WEBP.')
      return
    }
    if (archivo.size > MAX_BYTES_IMAGEN) {
      setErrorImagen('La imagen debe pesar menos de 280 KB.')
      return
    }
    const lector = new FileReader()
    lector.onload = () => setImagen(String(lector.result))
    lector.readAsDataURL(archivo)
  }

  const hoy = new Date().toISOString().slice(0, 10)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-border">
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vista} alt="Vista previa de la imagen de perfil" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-7 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="imagen-archivo"
            className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {vista ? 'Cambiar imagen' : 'Subir imagen (opcional)'}
          </label>
          <input
            id="imagen-archivo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={alSeleccionarImagen}
          />
          {vista && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit px-0 text-muted-foreground"
              onClick={() => {
                setImagen('')
                setQuitada(true)
              }}
            >
              <X aria-hidden="true" /> Quitar imagen
            </Button>
          )}
          <p className="text-xs text-muted-foreground">JPG, PNG o WEBP. Máximo 280 KB.</p>
          {(errorImagen || e.imagen) && (
            <p className="text-sm text-destructive">{errorImagen ?? e.imagen}</p>
          )}
        </div>
        <input type="hidden" name="imagen" value={imagen} />
        <input type="hidden" name="quitarImagen" value={quitada && !imagen ? '1' : ''} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombres" name="nombres" defaultValue={v.nombres} error={e.nombres} autoComplete="given-name" required />
        <Campo etiqueta="Apellidos" name="apellidos" defaultValue={v.apellidos} error={e.apellidos} autoComplete="family-name" required />
        <Campo etiqueta="DNI" name="dni" defaultValue={v.dni} error={e.dni} inputMode="text" required />
        <Campo
          etiqueta="Fecha de nacimiento"
          name="fechaNacimiento"
          type="date"
          max={hoy}
          defaultValue={v.fechaNacimiento}
          error={e.fechaNacimiento}
          autoComplete="bday"
          required
        />
        <Campo etiqueta="Lugar de nacimiento" name="lugarNacimiento" defaultValue={v.lugarNacimiento} error={e.lugarNacimiento} required />
        <Selector etiqueta="Género" name="genero" opciones={GENEROS} defaultValue={v.genero ?? ''} error={e.genero} required />
        <Campo
          etiqueta="Dirección de facturación"
          name="direccionFacturacion"
          defaultValue={v.direccionFacturacion}
          error={e.direccionFacturacion}
          autoComplete="street-address"
          className="sm:col-span-2"
          required
        />
        <Campo
          etiqueta="Correo electrónico"
          name="email"
          type="email"
          defaultValue={v.email}
          error={e.email}
          autoComplete="email"
          className="sm:col-span-2"
          required
        />
      </div>
    </div>
  )
}
