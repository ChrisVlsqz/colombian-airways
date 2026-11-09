'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { AlertaFormulario, Campo, CampoContrasena } from '@/components/form-field'
import { PersonalDataFields } from '@/components/personal-data-fields'
import { cancelarRegistro, reenviarOtpRegistro, registrarCliente, verificarRegistroOtp } from '@/app/actions/auth'
import { MENSAJE_POLITICA_CONTRASENA, type EstadoFormulario } from '@/lib/validacion'

export function RegistroForm() {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(registrarCliente, {})
  const [estadoOtp, accionOtp, pendienteOtp] = useActionState<EstadoFormulario, FormData>(verificarRegistroOtp, {})
  const [estadoReenvio, accionReenvio, pendienteReenvio] = useActionState<EstadoFormulario, FormData>(reenviarOtpRegistro, {})
  const [validationKey, setValidationKey] = useState(0)
  const v = estado.valores ?? {}
  const e = estado.errores ?? {}
  const challenge = estado.valores?.otpChallenge ?? estadoOtp.valores?.otpChallenge ?? estadoReenvio.valores?.otpChallenge

  if (estadoOtp.ok) return <div className="flex flex-col gap-4"><AlertaFormulario tipo="exito">{estadoOtp.mensaje}</AlertaFormulario><a className="text-sm font-medium text-primary underline" href={estadoOtp.valores?.intencionReserva === '1' ? '/iniciar-sesion?continuar=1' : '/iniciar-sesion'}>Iniciar sesión</a></div>
  if (challenge) return <div className="flex flex-col gap-4">
    <AlertaFormulario tipo={estadoReenvio.ok ? 'exito' : 'error'}>{estadoReenvio.mensaje ?? estado.mensaje ?? 'Ingresa el código que enviamos a tu correo.'}</AlertaFormulario>
    <form action={accionOtp} className="flex flex-col gap-4">
      <input type="hidden" name="challenge" value={challenge}/>
      <Campo etiqueta="Código de verificación" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required error={estadoOtp.errores?.codigo}/>
      <Button type="submit" disabled={pendienteOtp}>{pendienteOtp ? 'Verificando…' : 'Verificar correo'}</Button>
    </form>
    <form action={accionReenvio}><input type="hidden" name="challenge" value={challenge}/><Button type="submit" variant="outline" disabled={pendienteReenvio}>{pendienteReenvio ? 'Enviando…' : 'Reenviar código'}</Button></form>
    <form action={cancelarRegistro}><input type="hidden" name="challenge" value={challenge}/><Button type="submit" variant="ghost">Cancelar registro</Button></form>
  </div>

  return (
    <form action={accion} onSubmit={() => setValidationKey((key) => key + 1)} onReset={(event) => event.preventDefault()} className="flex flex-col gap-6" noValidate>
      {estado.mensaje && <AlertaFormulario tipo="error">{estado.mensaje}</AlertaFormulario>}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-lg font-semibold">Datos personales</legend>
        <PersonalDataFields valores={v} errores={e} validationKey={validationKey} />
      </fieldset>

      <Separator />

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-heading text-lg font-semibold">Datos de acceso</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Correo electrónico"
            name="email"
            type="email"
            defaultValue={v.email}
            error={e.email}
            validationKey={validationKey}
            autoComplete="email"
            required
          />
          <Campo
            etiqueta="Usuario"
            name="usuario"
            defaultValue={v.usuario}
            error={e.usuario}
            validationKey={validationKey}
            autoComplete="username"
            required
          />
          <CampoContrasena
            etiqueta="Contraseña"
            name="contrasena"
            error={e.contrasena}
            validationKey={validationKey}
            ayuda={MENSAJE_POLITICA_CONTRASENA}
            autoComplete="new-password"
            required
          />
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            name="aceptaDatos"
            defaultChecked={v.aceptaDatos === 'on'}
            className="mt-1 size-4 shrink-0 accent-primary"
            aria-invalid={e.aceptaDatos ? true : undefined}
          />
          <span>
            Acepto la política de tratamiento de datos personales de Colombian Airways y autorizo el uso de mi
            información para la gestión de mis reservas y compras.
          </span>
        </label>
        {e.aceptaDatos && <p className="text-sm text-destructive">{e.aceptaDatos}</p>}
      </div>

      <Button type="submit" size="lg" disabled={pendiente} className="h-11 text-base sm:w-fit sm:px-8">
        {pendiente ? 'Registrando…' : 'Crear cuenta'}
      </Button>
    </form>
  )
}
