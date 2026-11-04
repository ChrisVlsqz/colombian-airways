import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth, type Rol } from '@/lib/auth'
import { db } from '@/lib/db'
import { perfil } from '@/lib/db/schema'

export type UsuarioSesion = {
  id: string
  nombre: string
  usuario: string
  email: string
  imagen: string | null
  rol: Rol
  debeCambiarContrasena: boolean
}

const leerEstadoSesion = cache(async () => {
  let session: Awaited<ReturnType<typeof auth.api.getSession>>
  try {
    session = await auth.api.getSession({ headers: await headers() })
  } catch {
    // A revoked or malformed Better Auth cookie is an unauthenticated request.
    return { usuario: null, invalida: false }
  }
  if (!session?.user) return { usuario: null, invalida: false }
  const u = session.user as typeof session.user & {
    role?: string
    mustChangePassword?: boolean
    username?: string | null
    displayUsername?: string | null
  }
  const roles: Rol[] = ['cliente', 'administrador', 'root']
  if (!u.id || !u.name || !u.email || !u.role || !roles.includes(u.role as Rol)) {
    return { usuario: null, invalida: true }
  }
  return { usuario: {
    id: u.id,
    nombre: u.name,
    usuario: u.displayUsername ?? u.username ?? '',
    email: u.email,
    imagen: u.image ?? null,
    rol: u.role as Rol,
    debeCambiarContrasena: Boolean(u.mustChangePassword),
  }, invalida: false }
})

export const obtenerUsuarioActual = cache(async (): Promise<UsuarioSesion | null> =>
  (await leerEstadoSesion()).usuario,
)

export const tieneSesionInvalida = cache(async () => (await leerEstadoSesion()).invalida)

export async function requerirUsuario(
  roles?: Rol[],
  opciones: { permitirCambioContrasena?: boolean } = {},
) {
  const usuario = await obtenerUsuarioActual()
  if (!usuario) redirect('/iniciar-sesion')
  if (usuario.rol === 'administrador' && usuario.debeCambiarContrasena && !opciones.permitirCambioContrasena) {
    redirect('/perfil?cambiar-contrasena=1')
  }
  if (roles && !roles.includes(usuario.rol)) redirect('/acceso-denegado')
  return usuario
}

/** Root must replace the initial password before using any other function (HU-02 / HU-05). */
export async function requerirRootListo() {
  const usuario = await requerirUsuario(['root'])
  if (usuario.debeCambiarContrasena) redirect('/root/cambiar-contrasena')
  return usuario
}

export const obtenerPerfil = cache(async (userId: string) => {
  const [fila] = await db.select().from(perfil).where(eq(perfil.userId, userId)).limit(1)
  return fila ?? null
})

/** Same as requerirUsuario but returns an error instead of redirecting (for server actions). */
export async function usuarioParaAccion(roles?: Rol[]) {
  const usuario = await obtenerUsuarioActual()
  if (!usuario) throw new Error('No autenticado')
  if (roles && !roles.includes(usuario.rol)) throw new Error('Acceso denegado')
  return usuario
}
