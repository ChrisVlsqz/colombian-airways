'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Campo, CampoContrasena } from '@/components/form-field'
import { iniciarSesion } from '@/app/actions/auth'

export function LoginForm({ contraseñaActualizada = false, redirectAfterLogin }: { contraseñaActualizada?: boolean; redirectAfterLogin?: string }) {
  const [isLoading, setIsLoading] = useState(false)
  const [usuario, setUsuario] = useState('')
  const [alerta, setAlerta] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (contraseñaActualizada) {
      toast.success('Contraseña actualizada correctamente. Por seguridad, debes iniciar sesión de nuevo.')
    }
  }, [contraseñaActualizada])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) return
    setIsLoading(true)
    const formData = new FormData(event.currentTarget)
    if (redirectAfterLogin === '/check-in') formData.set('returnTo', '/check-in')
    try {
      const result = await iniciarSesion(formData)
      if (!result?.success) {
        setAlerta(result?.inactive ? result.message || '' : '')
        toast.error(result?.message || 'No fue posible iniciar sesión.')
        const passwordInput = formRef.current?.elements.namedItem('contrasena')
        if (passwordInput instanceof HTMLInputElement) passwordInput.value = ''
        return
      }
      setAlerta('')
      // Better Auth issues the new session cookie on successful sign-in, replacing
      // the cookie for any account previously signed in in this browser.
      window.location.assign(result.redirectTo || '/')
    } catch (error) {
      console.error('Error en el inicio de sesión:', error)
      toast.error('Ocurrió un error al iniciar sesión. Inténtalo de nuevo.')
      const passwordInput = formRef.current?.elements.namedItem('contrasena')
      if (passwordInput instanceof HTMLInputElement) passwordInput.value = ''
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      {redirectAfterLogin === '/check-in' && <input type="hidden" name="returnTo" value="/check-in" />}
      <Campo
        etiqueta="Usuario o Id"
        name="usuario"
        value={usuario}
        onChange={(event) => setUsuario(event.target.value)}
        autoComplete="username"
        required
      />
      <CampoContrasena
        etiqueta="Contraseña"
        name="contrasena"
        autoComplete="current-password"
        required
      />
      {alerta && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm font-medium text-destructive">{alerta}</p>}
      <Button type="submit" size="lg" disabled={isLoading} className="h-11 text-base">
        {isLoading ? 'Ingresando…' : 'Ingresar'}
      </Button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link className="text-primary underline" href="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
      </div>
    </form>
  )
}
