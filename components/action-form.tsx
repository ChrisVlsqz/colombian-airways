'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { AlertaFormulario, CampoContrasena } from '@/components/form-field'
import { actualizarPerfil, cambiarContrasena, confirmarCambioCorreo, reenviarOtpCambioCorreo, type ResultadoCambioContrasena } from '@/app/actions/perfil'
import { crearAdministrador } from '@/app/actions/root'
import { type EstadoFormulario, MENSAJE_POLITICA_CONTRASENA } from '@/lib/validacion'
import { Campo } from '@/components/form-field'
import { PersonalDataFields } from '@/components/personal-data-fields'
import { logout } from '@/lib/auth-client'

export function PerfilForm({ perfil, imagen, ocultarCredenciales = false }: { perfil: Record<string, string>; imagen: string | null; ocultarCredenciales?: boolean }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(actualizarPerfil, {})
  const [estadoCorreo, accionCorreo, pendienteCorreo] = useActionState<EstadoFormulario, FormData>(confirmarCambioCorreo, {})
  const [estadoReenvioCorreo, accionReenvioCorreo, pendienteReenvioCorreo] = useActionState<EstadoFormulario, FormData>(reenviarOtpCambioCorreo, {})
  const [validationKey, setValidationKey] = useState(0)
  return <div className="flex flex-col gap-5">
    <form action={accion} onSubmit={() => setValidationKey((key) => key + 1)} onReset={(event) => event.preventDefault()} className="flex flex-col gap-6" noValidate>
      {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
      <PersonalDataFields valores={{ ...perfil, ...estado.valores }} errores={estado.errores} imagenActual={imagen} validationKey={validationKey} />
      {ocultarCredenciales ? <><input type="hidden" name="email" value={estado.valores?.email ?? perfil.email}/><input type="hidden" name="usuario" value={estado.valores?.usuario ?? perfil.usuario}/></> : <>
        <Campo etiqueta="Correo electrónico" name="email" type="email" required autoComplete="email" defaultValue={estado.valores?.email ?? perfil.email} error={estado.errores?.email} validationKey={validationKey}/>
        <Campo etiqueta="Usuario" name="usuario" required defaultValue={estado.valores?.usuario ?? perfil.usuario} error={estado.errores?.usuario} validationKey={validationKey}/>
      </>}
      <Button type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Guardar perfil'}</Button>
    </form>
    {estado.valores?.otpChallenge && !estadoCorreo.ok && <div className="flex flex-col gap-4 rounded-lg border p-4">
      <p className="text-sm">Confirma el nuevo correo con el código enviado. El correo actual se mantiene hasta verificarlo.</p>
      <form action={accionCorreo} className="flex flex-col gap-4">
        <input type="hidden" name="challenge" value={estado.valores.otpChallenge}/>
        <Campo etiqueta="Código de verificación" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required error={estadoCorreo.errores?.codigo}/>
        <Button type="submit" disabled={pendienteCorreo}>{pendienteCorreo ? 'Verificando…' : 'Verificar nuevo correo'}</Button>
        {estadoCorreo.mensaje && <AlertaFormulario tipo={estadoCorreo.ok ? 'exito' : 'error'}>{estadoCorreo.mensaje}</AlertaFormulario>}
      </form>
      <form action={accionReenvioCorreo} className="flex flex-col gap-2">
        <input type="hidden" name="challenge" value={estado.valores.otpChallenge}/>
        <Button type="submit" variant="outline" disabled={pendienteReenvioCorreo}>{pendienteReenvioCorreo ? 'Enviando…' : 'Reenviar código'}</Button>
        {estadoReenvioCorreo.mensaje && <AlertaFormulario tipo={estadoReenvioCorreo.ok ? 'exito' : 'error'}>{estadoReenvioCorreo.mensaje}</AlertaFormulario>}
      </form>
    </div>}
  </div>
}

export function PerfilCredencialesForm({ perfil }: { perfil: Record<string, string> }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(actualizarPerfil, {})
  const [estadoCorreo, accionCorreo, pendienteCorreo] = useActionState<EstadoFormulario, FormData>(confirmarCambioCorreo, {})
  const [estadoReenvioCorreo, accionReenvioCorreo, pendienteReenvioCorreo] = useActionState<EstadoFormulario, FormData>(reenviarOtpCambioCorreo, {})
  const campos = ['tipoDocumento','numeroDocumento','paisOrigen','departamento','municipio','nombres','apellidos','fechaNacimiento','tipoVia','numeroVia','complementoVia','direccionAdicional','genero']
  return <div className="flex flex-col gap-5">
    <form action={accion} className="flex flex-col gap-4" noValidate>
      {campos.map((campo) => <input key={campo} type="hidden" name={campo} value={estado.valores?.[campo] ?? perfil[campo] ?? ''} />)}
      {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
      <Campo etiqueta="Usuario" name="usuario" required defaultValue={estado.valores?.usuario ?? perfil.usuario} error={estado.errores?.usuario}/>
      <Campo etiqueta="Correo electrónico" name="email" type="email" required defaultValue={estado.valores?.email ?? perfil.email} error={estado.errores?.email}/>
      <Button type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Guardar usuario y correo'}</Button>
    </form>
    {estado.valores?.otpChallenge && !estadoCorreo.ok && <div className="flex flex-col gap-4 rounded-lg border p-4">
      <p className="text-sm">Confirma el nuevo correo con el código enviado. El correo actual se mantiene hasta verificarlo.</p>
      <form action={accionCorreo} className="flex flex-col gap-4">
        <input type="hidden" name="challenge" value={estado.valores.otpChallenge}/>
        <Campo etiqueta="Código de verificación" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required error={estadoCorreo.errores?.codigo}/>
        <Button type="submit" disabled={pendienteCorreo}>{pendienteCorreo ? 'Verificando…' : 'Verificar nuevo correo'}</Button>
        {estadoCorreo.mensaje && <AlertaFormulario tipo={estadoCorreo.ok ? 'exito' : 'error'}>{estadoCorreo.mensaje}</AlertaFormulario>}
      </form>
      <form action={accionReenvioCorreo} className="flex flex-col gap-2">
        <input type="hidden" name="challenge" value={estado.valores.otpChallenge}/>
        <Button type="submit" variant="outline" disabled={pendienteReenvioCorreo}>{pendienteReenvioCorreo ? 'Enviando…' : 'Reenviar código'}</Button>
        {estadoReenvioCorreo.mensaje && <AlertaFormulario tipo={estadoReenvioCorreo.ok ? 'exito' : 'error'}>{estadoReenvioCorreo.mensaje}</AlertaFormulario>}
      </form>
    </div>}
  </div>
}

export function CambioContrasenaForm({ root = false }: { root?: boolean }) {
  const [estado, setEstado] = useState<ResultadoCambioContrasena | null>(null)
  const [pendiente, setPendiente] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPendiente(true)
    setEstado(null)
    try {
      const resultado = await cambiarContrasena(new FormData(event.currentTarget))
      setEstado(resultado)
      if (!resultado.success) {
        toast.error(resultado.message || 'Error al actualizar la contraseña')
        return
      }

      if (root) {
        if (resultado.redirectTo) window.location.assign(resultado.redirectTo)
        else toast.success(resultado.message)
        return
      }

      try {
        await Promise.race([
          logout(),
          new Promise<void>((resolve) => setTimeout(resolve, 1500)),
        ])
      } catch (error) {
        console.warn('La sesión ya fue invalidada en el servidor al cambiar la clave:', error)
      } finally {
        window.location.assign('/iniciar-sesion?updated=true')
      }
    } catch (error) {
      console.error('Error en cambio de contraseña:', error)
      toast.error('Ocurrió un error inesperado')
    } finally {
      setPendiente(false)
    }
  }

  return <form onSubmit={handleSubmit} className="flex flex-col gap-4">
    {estado && !estado.success && <AlertaFormulario tipo="error">{estado.message}</AlertaFormulario>}
    <CampoContrasena etiqueta="Contraseña actual" name="contrasenaActual" autoComplete="current-password" required error={estado?.errors?.contrasenaActual}/>
    <CampoContrasena etiqueta="Nueva contraseña" name="contrasenaNueva" autoComplete="new-password" required ayuda={MENSAJE_POLITICA_CONTRASENA} error={estado?.errors?.contrasenaNueva}/>
    <CampoContrasena etiqueta="Confirmar contraseña" name="contrasenaConfirmacion" autoComplete="new-password" required error={estado?.errors?.contrasenaConfirmacion}/>
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Actualizando…' : root ? 'Cambiar contraseña y continuar' : 'Actualizar contraseña'}</Button>
  </form>
}

export function CrearAdminForm() {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(crearAdministrador, {})
  return <form action={accion} className="flex flex-col gap-4">
    {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
    <Campo etiqueta="Usuario del administrador" name="usuario" required autoComplete="username" defaultValue={estado.valores?.usuario} error={estado.errores?.usuario}/>
    <Campo etiqueta="Correo electrónico" name="email" type="email" required autoComplete="email" defaultValue={estado.valores?.email} error={estado.errores?.email}/>
    <p className="text-sm text-muted-foreground">Enviaremos una clave temporal al correo. El administrador tendrá que cambiarla al iniciar sesión.</p>
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Creando y enviando clave…' : 'Crear administrador'}</Button>
  </form>
}
