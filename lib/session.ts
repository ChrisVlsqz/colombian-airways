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

export const obtenerUsuarioActual = cache(async (): Promise<UsuarioSesion | null> => {
  let session: Awaited<ReturnType<typeof auth.api.getSession>>
  try {
    session = await auth.api.getSession({ headers: await headers() })
  } catch {
    // A revoked or malformed Better Auth cookie is an unauthenticated request.
    return null
  }
  if (!session?.user) return null
  const u = session.user as typeof session.user & {
    role?: string
    mustChangePassword?: boolean
    username?: string | null
    displayUsername?: string | null
  }
  return {
    id: u.id,
    nombre: u.name,
    usuario: u.displayUsername ?? u.username ?? '',
    email: u.email,
    imagen: u.image ?? null,
    rol: (u.role as Rol) ?? 'cliente',
    debeCambiarContrasena: Boolean(u.mustChangePassword),
  }
})

export async function requerirUsuario(roles?: Rol[]) {
  const usuario = await obtenerUsuarioActual()
  if (!usuario) redirect('/iniciar-sesion')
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
