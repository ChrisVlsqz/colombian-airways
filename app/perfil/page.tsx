import { eq } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { PerfilForm, PerfilCredencialesForm, CambioContrasenaForm } from '@/components/action-form'
import { PerfilSubtabs } from '@/components/perfil-subtabs'
import { requerirUsuario, obtenerPerfil } from '@/lib/session'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { AdminSidebarShell } from '@/components/admin-sidebar'

export const metadata = { title: 'Mi perfil' }
export default async function PerfilPage({ searchParams }: { searchParams: Promise<{ completar?: string; seccion?: string }> }) {
  const sesion = await requerirUsuario(['cliente', 'administrador'], { permitirCambioContrasena: true })
  if (sesion.rol === 'administrador' && sesion.debeCambiarContrasena) {
    const contenido = <PageShell ancho="max-w-md" titulo="Cambia tu contraseña temporal" descripcion="Debes cambiar la clave temporal antes de acceder a los módulos de administración."><Panel><CambioContrasenaForm/></Panel></PageShell>
    return <AdminSidebarShell>{contenido}</AdminSidebarShell>
  }
  const [p, u] = await Promise.all([obtenerPerfil(sesion.id), db.select().from(user).where(eq(user.id, sesion.id)).limit(1)])
  const datos = p?.fechaNacimiento ? String(p.fechaNacimiento).slice(0, 10) : ''
  const params = await searchParams
  const completar = params.completar === '1' && sesion.rol === 'administrador'
  const seguridad = params.seccion === 'seguridad' && sesion.rol === 'administrador'
  const contenido = <PageShell titulo={completar ? 'Completa tu registro' : 'Mi perfil'} descripcion={completar ? 'Completa tus datos personales para terminar de configurar tu cuenta.' : 'Actualiza tus datos personales e imagen de perfil.'}>
    {sesion.rol === 'administrador' && !completar && <PerfilSubtabs active={seguridad ? 'seguridad' : 'informacion'}/>}
    <div className="flex flex-col gap-6">{seguridad ? <><Panel><h2 className="mb-5 font-heading text-xl font-semibold">Cambiar usuario o correo</h2><PerfilCredencialesForm perfil={{ tipoDocumento:p?.tipoDocumento ?? 'CC', numeroDocumento:p?.numeroDocumento ?? '', paisOrigen:p?.paisOrigen ?? '', departamento:p?.departamento ?? '', municipio:p?.municipio ?? '', nombres:p?.nombres ?? '', apellidos:p?.apellidos ?? '', fechaNacimiento:datos, tipoVia:p?.tipoVia ?? '', numeroVia:p?.numeroVia ?? '', complementoVia:p?.complementoVia ?? '', direccionAdicional:p?.direccionAdicional ?? '', genero:p?.genero ?? '', email:u[0]?.email ?? '', usuario:u[0]?.displayUsername ?? u[0]?.username ?? '' }}/></Panel><Panel><h2 className="mb-5 font-heading text-xl font-semibold">Cambiar contraseña</h2><CambioContrasenaForm/></Panel></> : <Panel><PerfilForm ocultarCredenciales={sesion.rol === 'administrador'} imagen={u[0]?.image ?? null} perfil={{ tipoDocumento:p?.tipoDocumento ?? 'CC', numeroDocumento:p?.numeroDocumento ?? '', paisOrigen:p?.paisOrigen ?? '', departamento:p?.departamento ?? '', municipio:p?.municipio ?? '', nombres:p?.nombres ?? '', apellidos:p?.apellidos ?? '', fechaNacimiento:datos, tipoVia:p?.tipoVia ?? '', numeroVia:p?.numeroVia ?? '', complementoVia:p?.complementoVia ?? '', direccionAdicional:p?.direccionAdicional ?? '', genero:p?.genero ?? '', email:u[0]?.email ?? '', usuario:u[0]?.displayUsername ?? u[0]?.username ?? '' }}/></Panel>}</div>
  </PageShell>
  return sesion.rol === 'administrador' ? <AdminSidebarShell>{contenido}</AdminSidebarShell> : contenido
}
