import Link from 'next/link'
import { and, asc, count, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { MensajeForm } from '@/components/mensaje-form'
import { requerirUsuario } from '@/lib/session'
import { db } from '@/lib/db'
import { mensaje, perfil, user } from '@/lib/db/schema'
import { FormattedTimestamp } from '@/components/formatted-flight-time'

export const metadata = { title: 'Bandeja de mensajes' }
export default async function AdminMensajesPage({ searchParams }: { searchParams: Promise<{ q?: string; cliente?: string; pagina?: string }> }) {
  const admin = await requerirUsuario(['administrador'])
  const filtros = await searchParams, q = filtros.q?.trim() ?? '', pagina = Math.max(1, Number.parseInt(filtros.pagina ?? '1', 10) || 1)
  const criterios = q ? or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`), ilike(perfil.numeroDocumento, `%${q}%`)) : undefined
  const ultimos = db.selectDistinctOn([mensaje.clienteId], { clienteId: mensaje.clienteId, texto: mensaje.texto, createdAt: mensaje.createdAt })
    .from(mensaje).innerJoin(user, eq(user.id, mensaje.clienteId)).leftJoin(perfil, eq(perfil.userId, user.id))
    .where(and(eq(user.role, 'cliente'), criterios)).orderBy(mensaje.clienteId, desc(mensaje.createdAt)).as('ultimos_chats')
  const [cuentaChats] = await db.select({ total: count() }).from(ultimos)
  const totalPaginas = Math.max(1, Math.ceil(Number(cuentaChats?.total ?? 0) / 50)), paginaActual = Math.min(pagina, totalPaginas)
  const lista = await db.select().from(ultimos).orderBy(desc(ultimos.createdAt)).limit(50).offset((paginaActual - 1) * 50)
  const clienteIds = lista.map((c) => c.clienteId)
  const [clientes, noLeidos] = await Promise.all([
    clienteIds.length ? db.select({ id:user.id, name:user.name, email:user.email, image:user.image }).from(user).where(inArray(user.id,clienteIds)) : Promise.resolve([]),
    clienteIds.length ? db.select({ id:mensaje.clienteId, total:count() }).from(mensaje).where(and(inArray(mensaje.clienteId,clienteIds), eq(mensaje.leido, false), ne(mensaje.remitenteId, admin.id))).groupBy(mensaje.clienteId) : Promise.resolve([]),
  ])
  const seleccionado = lista.some(c => c.clienteId === filtros.cliente) ? filtros.cliente! : ''
  if (seleccionado) await db.update(mensaje).set({ leido:true }).where(and(eq(mensaje.clienteId, seleccionado), eq(mensaje.leido, false), ne(mensaje.remitenteId, admin.id)))
  const conversacion = seleccionado ? (await db.select({ id:mensaje.id, remitenteId:mensaje.remitenteId, remitenteRol:user.role, remitenteNombre:user.name, remitenteUsuario:user.displayUsername, texto:mensaje.texto, createdAt:mensaje.createdAt, leido:mensaje.leido }).from(mensaje).innerJoin(user,eq(user.id,mensaje.remitenteId)).where(eq(mensaje.clienteId,seleccionado)).orderBy(desc(mensaje.createdAt)).limit(100)).reverse() : []
  const mapaClientes = new Map(clientes.map(c => [c.id,c])), mapaNoLeidos = new Map(noLeidos.map(c => [c.id,Number(c.total)]))
  const query = new URLSearchParams(); if(q) query.set('q',q); query.set('pagina',String(paginaActual))
  return <PageShell titulo="Bandeja de mensajes" descripcion="Consulta y responde las conversaciones de los clientes." ancho="max-w-7xl">
    <div className="grid min-h-[70vh] gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Panel className="flex min-h-[70vh] flex-col p-0 md:p-0">
        {seleccionado ? <><header className="flex items-center gap-3 border-b p-4"><Avatar name={mapaClientes.get(seleccionado)?.name ?? 'Cliente'} image={mapaClientes.get(seleccionado)?.image ?? null}/><div><p className="font-semibold">{mapaClientes.get(seleccionado)?.name ?? 'Cliente'}</p><p className="text-xs text-muted-foreground">{mapaClientes.get(seleccionado)?.email}</p></div></header><div className="flex-1 space-y-3 overflow-y-auto p-4">{conversacion.map(m => {const mio=m.remitenteRol==='administrador';return <article key={m.id} className={`max-w-[82%] rounded-2xl px-4 py-3 ${mio?'ml-auto rounded-br-sm bg-primary text-primary-foreground':'rounded-bl-sm bg-muted'}`}><p className="mb-1 text-xs font-semibold">{mio?`Administrador · ${m.remitenteUsuario??m.remitenteNombre}`:`Cliente · ${m.remitenteNombre}`}</p><p className="whitespace-pre-wrap break-words text-sm">{m.texto}</p><time className="mt-2 block text-right text-[11px] opacity-70"><FormattedTimestamp value={m.createdAt.toISOString()}/></time><span className="block text-right text-[11px] opacity-70">{mio?(m.leido?'Leído':'Enviado'):'Recibido'}</span></article>})}</div><div className="border-t p-4"><MensajeForm clienteId={seleccionado}/></div></> : <div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><div className="mb-3 flex size-14 items-center justify-center rounded-full bg-muted text-2xl">✉</div><h2 className="font-heading text-xl font-semibold">Bienvenido a la bandeja de mensajes</h2><p className="mt-2 text-sm text-muted-foreground">Selecciona un chat de la lista para leer y responder.</p></div>}
      </Panel>
      <Panel className="flex min-h-0 flex-col p-0 md:p-0"><form method="get" className="border-b p-3"><input type="hidden" name="pagina" value="1"/><input name="q" defaultValue={q} placeholder="Buscar chats" aria-label="Buscar chats" className="h-10 w-full rounded-full border bg-muted/50 px-4 text-sm"/></form><div className="min-h-0 flex-1 overflow-y-auto">{lista.map(c=>{const cliente=mapaClientes.get(c.clienteId);const unread=mapaNoLeidos.get(c.clienteId)??0;const params=new URLSearchParams(query);params.set('cliente',c.clienteId);return <Link key={c.clienteId} href={`/admin/mensajes?${params}`} className={`flex items-center gap-3 border-b px-3 py-3 hover:bg-muted/70 ${seleccionado===c.clienteId?'bg-muted':''}`}><Avatar name={cliente?.name??'Cliente'} image={cliente?.image??null}/><div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><p className="truncate font-medium">{cliente?.name??'Cliente'}</p><time className="shrink-0 text-[10px] text-muted-foreground"><FormattedTimestamp value={c.createdAt.toISOString()}/></time></div><div className="mt-1 flex items-center justify-between gap-2"><p className="truncate text-xs text-muted-foreground">{c.texto}</p>{unread>0&&<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">{unread>99?'99+':unread}</span>}</div></div></Link>})}{!lista.length&&<p className="p-5 text-sm text-muted-foreground">No hay chats para mostrar.</p>}</div><div className="flex items-center justify-between border-t p-3 text-sm"><span>Página {paginaActual} de {totalPaginas}</span><div className="flex gap-3">{paginaActual>1&&<Link href={pageHref(q,paginaActual-1)}>Anterior</Link>}{paginaActual<totalPaginas&&<Link href={pageHref(q,paginaActual+1)}>Siguiente</Link>}</div></div></Panel>
    </div>
  </PageShell>
}

function Avatar({name,image}:{name:string;image:string|null}){return image?<img src={image} alt="" className="size-11 shrink-0 rounded-full object-cover"/>:<div aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">{name.trim().charAt(0).toUpperCase()}</div>}
function pageHref(q:string,pagina:number){const p=new URLSearchParams();if(q)p.set('q',q);p.set('pagina',String(pagina));return `/admin/mensajes?${p}`}
