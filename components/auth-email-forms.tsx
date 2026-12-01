'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Campo, CampoContrasena, AlertaFormulario } from '@/components/form-field'
import { recuperarContrasenaPorFechaNacimiento } from '@/app/actions/auth'
import { MENSAJE_POLITICA_CONTRASENA, type EstadoFormulario } from '@/lib/validacion'

function Estado({ estado }: { estado: EstadoFormulario }) {
  return estado.mensaje ? <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario> : null
}

export function RecuperarContrasenaForm() {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(recuperarContrasenaPorFechaNacimiento, {})
  const [pasoNuevaContrasena, setPasoNuevaContrasena] = useState(false)
  const token = estado.valores?.token
  const otpChallenge = estado.valores?.otpChallenge
  useEffect(() => {
    if (token) setPasoNuevaContrasena(true)
  }, [token])
  return <form action={accion} className="flex flex-col gap-4">
    <Estado estado={estado}/>
    {estado.ok && !token && !otpChallenge ? <Link className="text-sm text-primary underline" href="/iniciar-sesion">Volver a iniciar sesión</Link> : pasoNuevaContrasena && token ? <>
      <input type="hidden" name="token" value={token}/>
      <CampoContrasena etiqueta="Nueva contraseña" name="contrasena" autoComplete="new-password" required ayuda={MENSAJE_POLITICA_CONTRASENA} error={estado.errores?.contrasena}/>
      <CampoContrasena etiqueta="Confirmar contraseña" name="confirmacion" autoComplete="new-password" required error={estado.errores?.confirmacion}/>
      <Button type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Restablecer contraseña'}</Button>
    </> : otpChallenge ? <>
      <input type="hidden" name="challenge" value={otpChallenge}/>
      <Campo etiqueta="Código de verificación" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} error={estado.errores?.codigo}/>
      <Button type="submit" disabled={pendiente}>{pendiente ? 'Verificando…' : 'Verificar código'}</Button>
      <Button type="submit" name="reenviar" value="1" formNoValidate variant="outline" disabled={pendiente}>{pendiente ? 'Enviando…' : 'Reenviar código'}</Button>
      <p className="text-xs text-muted-foreground">El código vence en 15 minutos. Solicita otro código si venció.</p>
    </> : <>
      <Campo etiqueta="Correo electrónico" name="email" type="email" autoComplete="email" required defaultValue={estado.valores?.email} error={estado.errores?.email}/>
      <Campo etiqueta="Fecha de nacimiento" name="fechaNacimiento" type="date" required defaultValue={estado.valores?.fechaNacimiento} error={estado.errores?.fechaNacimiento}/>
      <Button type="submit" disabled={pendiente}>{pendiente ? 'Validando…' : 'Continuar'}</Button>
      <p className="text-xs text-muted-foreground">Por seguridad, tras cinco intentos fallidos la recuperación se pausa durante 15 minutos.</p>
    </>}
    {!(estado.ok && !token && !otpChallenge) && <Link className="text-sm text-primary underline" href="/iniciar-sesion">Volver al inicio de sesión</Link>}
  </form>
}
