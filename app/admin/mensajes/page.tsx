import { and, asc, eq, inArray, ne } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { MensajeForm } from '@/components/mensaje-form'
import { requerirUsuario } from '@/lib/session'
import { db } from '@/lib/db'
import { mensaje, user } from '@/lib/db/schema'

export const metadata = { title: 'Bandeja de mensajes' }
export default async function AdminMensajesPage() {
  const admin = await requerirUsuario(['administrador'])
  const conversaciones = await db.select({ clienteId: mensaje.clienteId }).from(mensaje).orderBy(asc(mensaje.createdAt))
  const ids = [...new Set(conversaciones.map(c => c.clienteId))]
  if (ids.length) {
    await db.update(mensaje).set({ leido: true }).where(and(
      inArray(mensaje.clienteId, ids), eq(mensaje.leido, false), ne(mensaje.remitenteId, admin.id),
    ))
  }
  const clientes = ids.length ? await db.select({ id:user.id, name:user.name }).from(user) : []
  const datosConversaciones = await Promise.all(ids.map(async id => ({
    id,
    cliente: clientes.find(c => c.id === id),
    mensajes: await db.select().from(mensaje).where(eq(mensaje.clienteId,id)).orderBy(asc(mensaje.createdAt)),
  })))
  return <PageShell titulo="Bandeja de mensajes" descripcion="Consulta y responde las conversaciones de los clientes.">
    <div className="space-y-5">{datosConversaciones.length ? datosConversaciones.map(({ id, cliente, mensajes: rows }) =>
      <Panel key={id} className="flex flex-col gap-4"><h2 className="font-semibold">{cliente?.name ?? 'Cliente'}</h2><div className="max-h-72 space-y-3 overflow-y-auto">
        {rows.map(m => <article key={m.id} className={`max-w-[85%] rounded-xl p-3 ${m.remitenteId === admin.id ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'}`}><p className="whitespace-pre-wrap break-words">{m.texto}</p><time className="mt-2 block text-xs opacity-70">{m.createdAt.toLocaleString('es-CO')}</time></article>)}
      </div><MensajeForm clienteId={id}/></Panel>
    ) : <Panel><p className="text-sm text-muted-foreground">No hay conversaciones pendientes.</p></Panel>}</div>
  </PageShell>
}
