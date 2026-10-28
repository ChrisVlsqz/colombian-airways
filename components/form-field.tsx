'use client'

import { useEffect, useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type CampoProps = React.ComponentProps<'input'> & {
  etiqueta: string
  error?: string
  ayuda?: string
  validationKey?: number
}

export function Campo({ etiqueta, error, ayuda, className, id, validationKey, onChange, ...props }: CampoProps) {
  const generado = useId()
  const campoId = id ?? generado
  const descId = `${campoId}-desc`
  const [errorVisible, setErrorVisible] = useState(error)
  useEffect(() => setErrorVisible(error), [error, validationKey])
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={campoId}>{etiqueta}</Label>
      <Input
        id={campoId}
        aria-invalid={errorVisible ? true : undefined}
        aria-describedby={errorVisible || ayuda ? descId : undefined}
        className="h-10"
        onChange={(event) => {
          onChange?.(event)
          if (errorVisible) setErrorVisible(undefined)
        }}
        {...props}
      />
      <MensajeCampo id={descId} error={errorVisible} ayuda={ayuda} />
    </div>
  )
}

export function CampoContrasena({ etiqueta, error, ayuda, className, id, validationKey, onChange, ...props }: CampoProps) {
  const generado = useId()
  const campoId = id ?? generado
  const descId = `${campoId}-desc`
  const [visible, setVisible] = useState(false)
  const [errorVisible, setErrorVisible] = useState(error)
  useEffect(() => setErrorVisible(error), [error, validationKey])
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={campoId}>{etiqueta}</Label>
      <div className="relative">
        <Input
          id={campoId}
          type={visible ? 'text' : 'password'}
          aria-invalid={errorVisible ? true : undefined}
          aria-describedby={errorVisible || ayuda ? descId : undefined}
          className="h-10 pr-10"
          onChange={(event) => {
            onChange?.(event)
            if (errorVisible) setErrorVisible(undefined)
          }}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <MensajeCampo id={descId} error={errorVisible} ayuda={ayuda} />
    </div>
  )
}

type SelectorProps = React.ComponentProps<'select'> & {
  etiqueta: string
  error?: string
  opciones: readonly string[]
  validationKey?: number
}

export function Selector({ etiqueta, error, opciones, className, id, validationKey, onChange, ...props }: SelectorProps) {
  const generado = useId()
  const campoId = id ?? generado
  const descId = `${campoId}-desc`
  const [errorVisible, setErrorVisible] = useState(error)
  useEffect(() => setErrorVisible(error), [error, validationKey])
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={campoId}>{etiqueta}</Label>
      <select
        id={campoId}
        aria-invalid={errorVisible ? true : undefined}
        aria-describedby={errorVisible ? descId : undefined}
        className="h-10 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
        onChange={(event) => {
          onChange?.(event)
          if (errorVisible) setErrorVisible(undefined)
        }}
        {...props}
      >
        <option value="">Selecciona una opción</option>
        {opciones.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <MensajeCampo id={descId} error={errorVisible} />
    </div>
  )
}

function MensajeCampo({ id, error, ayuda }: { id: string; error?: string; ayuda?: string }) {
  if (error) {
    return (
      <p id={id} className="text-sm text-destructive">
        {error}
      </p>
    )
  }
  if (ayuda) {
    return (
      <p id={id} className="text-xs text-muted-foreground">
        {ayuda}
      </p>
    )
  }
  return null
}

export function AlertaFormulario({ tipo, children }: { tipo: 'error' | 'exito'; children: React.ReactNode }) {
  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-4 py-3 text-sm',
        tipo === 'error'
          ? 'border-destructive/30 bg-destructive/5 text-destructive'
          : 'border-emerald-600/30 bg-emerald-50 text-emerald-800',
      )}
    >
      {children}
    </div>
  )
}
