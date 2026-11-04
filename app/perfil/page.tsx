import { eq } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { PerfilForm, CambioContrasenaForm } from '@/components/action-form'
import { requerirUsuario, obtenerPerfil } from '@/lib/session'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'

export const metadata = { title: 'Mi perfil' }
export default async function PerfilPage({ searchParams }: { searchParams: Promise<{ completar?: string }> }) {
  const sesion = await requerirUsuario(['cliente', 'administrador'], { permitirCambioContrasena: true })
  if (sesion.rol === 'administrador' && sesion.debeCambiarContrasena) {
    return <PageShell ancho="max-w-md" titulo="Cambia tu contraseña temporal" descripcion="Debes cambiar la clave temporal antes de acceder a los módulos de administración.">
      <Panel><CambioContrasenaForm/></Panel>
    </PageShell>
  }
  const [p, u] = await Promise.all([obtenerPerfil(sesion.id), db.select().from(user).where(eq(user.id, sesion.id)).limit(1)])
  const datos = p?.fechaNacimiento ? String(p.fechaNacimiento).slice(0, 10) : ''
  const completar = (await searchParams).completar === '1' && sesion.rol === 'administrador'
  return <PageShell titulo={completar ? 'Completa tu registro' : 'Mi perfil'} descripcion={completar ? 'Completa tus datos personales para terminar de configurar tu cuenta.' : 'Actualiza tus datos personales e imagen de perfil.'}>
    <div className="flex flex-col gap-6"><Panel><PerfilForm imagen={u[0]?.image ?? null} perfil={{ tipoDocumento:p?.tipoDocumento ?? 'CC', numeroDocumento:p?.numeroDocumento ?? '', paisOrigen:p?.paisOrigen ?? '', departamento:p?.departamento ?? '', municipio:p?.municipio ?? '', nombres:p?.nombres ?? '', apellidos:p?.apellidos ?? '', fechaNacimiento:datos, tipoVia:p?.tipoVia ?? '', numeroVia:p?.numeroVia ?? '', complementoVia:p?.complementoVia ?? '', direccionAdicional:p?.direccionAdicional ?? '', genero:p?.genero ?? '', email:u[0]?.email ?? '', usuario:u[0]?.displayUsername ?? u[0]?.username ?? '' }}/></Panel>
      <Panel><h2 className="mb-5 font-heading text-xl font-semibold">Cambiar contraseña</h2><CambioContrasenaForm/></Panel></div>
  </PageShell>
}
