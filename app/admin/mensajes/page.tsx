import { and, asc, eq, inArray, ne, ilike, or, gte, lt } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { MensajeForm } from '@/components/mensaje-form'
import { requerirUsuario } from '@/lib/session'
import { db } from '@/lib/db'
import { mensaje, perfil, user } from '@/lib/db/schema'
import { FormattedTimestamp } from '@/components/formatted-flight-time'

export const metadata = { title: 'Bandeja de mensajes' }
export default async function AdminMensajesPage({ searchParams }: { searchParams: Promise<{ q?: string; fecha?: string }> }) {
  const filtros = await searchParams
  const admin = await requerirUsuario(['administrador'])
  const desde = filtros.fecha ? new Date(`${filtros.fecha}T00:00:00`) : null
  const hasta = desde ? new Date(desde.getTime() + 86400000) : null
  const condicionesFecha = desde && hasta ? and(gte(mensaje.createdAt, desde), lt(mensaje.createdAt, hasta)) : undefined
  const conversaciones = await db.select({ clienteId: mensaje.clienteId }).from(mensaje).where(condicionesFecha).orderBy(asc(mensaje.createdAt))
  const ids = [...new Set(conversaciones.map(c => c.clienteId))]
  if (ids.length) {
    await db.update(mensaje).set({ leido: true }).where(and(
      inArray(mensaje.clienteId, ids), eq(mensaje.leido, false), ne(mensaje.remitenteId, admin.id),
    ))
  }
  const q = filtros.q?.trim()
  const clientes = ids.length ? await db.select({ id:user.id, name:user.name, email:user.email, numero:perfil.numeroDocumento }).from(user).leftJoin(perfil, eq(perfil.userId, user.id)).where(q ? or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`), ilike(perfil.numeroDocumento, `%${q}%`)) : undefined) : []
  const permitidos = new Set(clientes.map(c => c.id))
  const datosConversaciones = await Promise.all(ids.filter(id => !q || permitidos.has(id)).map(async id => ({
    id,
    cliente: clientes.find(c => c.id === id),
    mensajes: await db.select({
      id: mensaje.id,
      remitenteId: mensaje.remitenteId,
      remitenteRol: user.role,
      remitenteNombre: user.name,
      remitenteUsuario: user.displayUsername,
      texto: mensaje.texto,
      createdAt: mensaje.createdAt,
      leido: mensaje.leido,
    }).from(mensaje).innerJoin(user, eq(user.id, mensaje.remitenteId)).where(eq(mensaje.clienteId,id)).orderBy(asc(mensaje.createdAt)),
  })))
  return <PageShell titulo="Bandeja de mensajes" descripcion="Consulta y responde las conversaciones de los clientes.">
    <form className="mb-5 flex flex-wrap gap-3" method="get"><input name="q" defaultValue={q} placeholder="Nombre, correo o documento" className="h-10 min-w-64 rounded-md border bg-background px-3"/><input name="fecha" type="date" defaultValue={filtros.fecha} className="h-10 rounded-md border bg-background px-3"/><button className="rounded-md bg-primary px-4 text-primary-foreground">Buscar</button></form>
    <div className="space-y-5">{datosConversaciones.length ? datosConversaciones.map(({ id, cliente, mensajes: rows }) =>
      <Panel key={id} id={`conversacion-${id}`} className="flex flex-col gap-4"><a href={`#conversacion-${id}`} className="font-semibold">{cliente?.name ?? 'Cliente'} · {cliente?.email}</a><div className="max-h-72 space-y-3 overflow-y-auto">
        {rows.map(m => {
          const enviadoPorAdministracion = m.remitenteRol === 'administrador'
          return <article key={m.id} className={`max-w-[85%] rounded-xl p-3 ${enviadoPorAdministracion ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'}`}>
            <p className="mb-1 text-xs font-semibold">{enviadoPorAdministracion ? `Respondió: ${m.remitenteUsuario ?? m.remitenteNombre}` : 'Cliente'}</p>
            <p className="whitespace-pre-wrap break-words">{m.texto}</p>
            <time className="mt-2 block text-xs opacity-70"><FormattedTimestamp value={m.createdAt.toISOString()}/></time>
            <span className="mt-1 block text-xs opacity-70">{enviadoPorAdministracion ? (m.leido ? 'Leído por el cliente' : 'Enviado') : 'Recibido del cliente'}</span>
          </article>
        })}
      </div><MensajeForm clienteId={id}/></Panel>
    ) : <Panel><p className="text-sm text-muted-foreground">No hay conversaciones pendientes.</p></Panel>}</div>
  </PageShell>
}
