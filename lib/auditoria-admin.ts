import 'server-only'
import { headers } from 'next/headers'
import { db } from '@/lib/db'
import { auditoriaAdmin } from '@/lib/db/schema'
import type { UsuarioSesion } from '@/lib/session'

export async function registrarAuditoriaAdmin(input: {
  admin: UsuarioSesion
  accion: string
  modulo: string
  entidad: string
  registroId?: string | number
  anteriores?: unknown
  nuevos?: unknown
}) {
  const requestHeaders = await headers()
  const ip = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? requestHeaders.get('x-real-ip') ?? null
  await db.insert(auditoriaAdmin).values({
    administradorId: input.admin.id,
    administradorNombre: input.admin.nombre,
    administradorCorreo: input.admin.email,
    accion: input.accion,
    modulo: input.modulo,
    entidad: input.entidad,
    registroId: input.registroId == null ? null : String(input.registroId),
    valoresAnteriores: input.anteriores == null ? null : JSON.stringify(input.anteriores),
    valoresNuevos: input.nuevos == null ? null : JSON.stringify(input.nuevos),
    ip,
  })
}
