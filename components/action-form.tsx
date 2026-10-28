'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { AlertaFormulario, CampoContrasena } from '@/components/form-field'
import { actualizarPerfil, cambiarContrasena } from '@/app/actions/perfil'
import { crearAdministrador } from '@/app/actions/root'
import { type EstadoFormulario, MENSAJE_POLITICA_CONTRASENA } from '@/lib/validacion'
import { Campo } from '@/components/form-field'
import { PersonalDataFields } from '@/components/personal-data-fields'

export function PerfilForm({ perfil, imagen }: { perfil: Record<string, string>; imagen: string | null }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(actualizarPerfil, {})
  const [validationKey, setValidationKey] = useState(0)
  return <form action={accion} onSubmit={() => setValidationKey((key) => key + 1)} onReset={(event) => event.preventDefault()} className="flex flex-col gap-6" noValidate>
    {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
    <PersonalDataFields valores={{ ...perfil, ...estado.valores }} errores={estado.errores} imagenActual={imagen} validationKey={validationKey} />
    <Campo etiqueta="Correo electrónico" name="email" type="email" required autoComplete="email" defaultValue={estado.valores?.email ?? perfil.email} error={estado.errores?.email} validationKey={validationKey}/>
    <Campo etiqueta="Usuario" name="usuario" required defaultValue={estado.valores?.usuario ?? perfil.usuario} error={estado.errores?.usuario} validationKey={validationKey}/>
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Guardar perfil'}</Button>
  </form>
}

export function CambioContrasenaForm({ root = false }: { root?: boolean }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(cambiarContrasena, {})
  return <form action={accion} className="flex flex-col gap-4">
    {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
    <CampoContrasena etiqueta="Contraseña actual" name="contrasenaActual" autoComplete="current-password" required error={estado.errores?.contrasenaActual}/>
    <CampoContrasena etiqueta="Nueva contraseña" name="contrasenaNueva" autoComplete="new-password" required ayuda={MENSAJE_POLITICA_CONTRASENA} error={estado.errores?.contrasenaNueva}/>
    <CampoContrasena etiqueta="Confirmar contraseña" name="contrasenaConfirmacion" autoComplete="new-password" required error={estado.errores?.contrasenaConfirmacion}/>
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Actualizando…' : root ? 'Cambiar contraseña y continuar' : 'Actualizar contraseña'}</Button>
  </form>
}

export function CrearAdminForm() {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(crearAdministrador, {})
  return <form action={accion} className="flex flex-col gap-4">
    {estado.mensaje && <AlertaFormulario tipo={estado.ok ? 'exito' : 'error'}>{estado.mensaje}</AlertaFormulario>}
    <Campo etiqueta="Usuario del administrador" name="usuario" required defaultValue={estado.valores?.usuario} error={estado.errores?.usuario}/>
    <CampoContrasena etiqueta="Contraseña inicial" name="contrasena" required autoComplete="new-password" ayuda={MENSAJE_POLITICA_CONTRASENA} error={estado.errores?.contrasena}/>
    <Button type="submit" disabled={pendiente}>{pendiente ? 'Creando…' : 'Crear administrador'}</Button>
  </form>
}
