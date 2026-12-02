import { and, asc, desc, eq, ne } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { MensajeForm } from '@/components/mensaje-form'
import { requerirUsuario } from '@/lib/session'
import { db } from '@/lib/db'
import { mensaje, user } from '@/lib/db/schema'
import { FormattedTimestamp } from '@/components/formatted-flight-time'

export const metadata = { title: 'Mensajes' }
export default async function MensajesPage() {
  const usuario = await requerirUsuario(['cliente'])
  await db.update(mensaje).set({ leido: true }).where(and(eq(mensaje.clienteId, usuario.id), ne(mensaje.remitenteId, usuario.id), eq(mensaje.leido, false)))
  const rows = await db.select({
    id: mensaje.id,
    remitenteId: mensaje.remitenteId,
    remitenteRol: user.role,
    remitenteNombre: user.name,
    remitenteUsuario: user.displayUsername,
    texto: mensaje.texto,
    createdAt: mensaje.createdAt,
    leido: mensaje.leido,
  }).from(mensaje).innerJoin(user, eq(user.id, mensaje.remitenteId))
    .where(eq(mensaje.clienteId, usuario.id)).orderBy(desc(mensaje.createdAt)).limit(100)
  rows.reverse()
  return <PageShell titulo="Mensajes" descripcion="Escribe a nuestro equipo y consulta tus conversaciones.">
    <Panel className="flex flex-col gap-6"><div className="max-h-[28rem] space-y-3 overflow-y-auto" aria-live="polite">
      {rows.length ? rows.map(m => <article key={m.id} className={`max-w-[85%] rounded-xl p-4 ${m.remitenteId === usuario.id ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'}`}>
        <p className="mb-1 text-xs font-semibold">{m.remitenteId === usuario.id ? `Tú · ${m.remitenteNombre}` : m.remitenteRol === 'administrador' ? `Administrador · ${m.remitenteUsuario ?? m.remitenteNombre}` : `Cliente · ${m.remitenteNombre}`}</p>
        <p className="whitespace-pre-wrap break-words">{m.texto}</p><time className="mt-2 block text-xs opacity-70"><FormattedTimestamp value={m.createdAt.toISOString()}/></time><span className="mt-1 block text-xs opacity-70">{m.remitenteId === usuario.id ? (m.leido ? 'Leído' : 'Enviado') : 'Recibido'}</span>
      </article>) : <p className="text-sm text-muted-foreground">Aún no tienes mensajes. Envíanos el primero.</p>}
    </div><MensajeForm/></Panel>
  </PageShell>
}
