'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { AlertaFormulario, Campo, CampoContrasena } from '@/components/form-field'
import { iniciarSesion } from '@/app/actions/auth'
import type { EstadoFormulario } from '@/lib/validacion'

export function LoginForm() {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(iniciarSesion, {})
  const e = estado.errores ?? {}
  return (
    <form action={accion} className="flex flex-col gap-5" noValidate>
      {estado.mensaje && <AlertaFormulario tipo="error">{estado.mensaje}</AlertaFormulario>}
      <Campo
        etiqueta="Usuario o Id"
        name="usuario"
        defaultValue={estado.valores?.usuario}
        error={e.usuario}
        autoComplete="username"
        required
      />
      <CampoContrasena
        etiqueta="Contraseña"
        name="contrasena"
        error={e.contrasena}
        autoComplete="current-password"
        required
      />
      <Button type="submit" size="lg" disabled={pendiente} className="h-11 text-base">
        {pendiente ? 'Ingresando…' : 'Ingresar'}
      </Button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link className="text-primary underline" href="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
      </div>
    </form>
  )
}
