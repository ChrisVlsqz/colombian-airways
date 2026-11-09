import { PageShell, Panel } from '@/components/page-shell'
import { requerirUsuario } from '@/lib/session'
import { listarNoticiasAdmin } from '@/app/actions/noticias'
import { AdminNoticiaForm, CambiarEstadoNoticiaButton } from '@/components/admin-noticias'
import { extraerContenidoNoticia } from '@/lib/noticias'

export const metadata = { title: 'Administración de noticias' }

export default async function AdministrarNoticiasPage() {
  await requerirUsuario(['administrador'])
  const rows = await listarNoticiasAdmin()
  return <PageShell titulo="Administración de noticias" descripcion="Publica anuncios generales y consulta las noticias generadas por el sistema.">
    <Panel className="mb-6"><h2 className="mb-4 font-heading text-xl font-semibold">Crear noticia general</h2><AdminNoticiaForm/></Panel>
    <section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Publicaciones recientes</h2>
      {rows.length ? rows.map((item) => { const data = extraerContenidoNoticia(item.contenido); return <Panel key={item.idNoticia} className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="space-y-2">{data.imagen && <img src={data.imagen} alt={`Imagen alusiva: ${item.titulo}`} className="h-36 w-full max-w-sm rounded-lg object-cover"/>}<div className="flex items-center gap-2"><h3 className="font-semibold">{item.titulo}</h3><span className="rounded-full bg-muted px-2 py-1 text-xs">{item.tipo}</span><span className={`rounded-full px-2 py-1 text-xs ${item.activa ? 'bg-emerald-100 text-emerald-800' : 'bg-muted text-muted-foreground'}`}>{item.activa ? 'Publicada' : 'Desactivada'}</span></div><p className="whitespace-pre-wrap text-sm">{data.contenido}</p><p className="text-xs text-muted-foreground">{item.createdAt.toLocaleString('es-CO')}</p></div>
        {item.tipo === 'GENERAL' && <CambiarEstadoNoticiaButton id={item.idNoticia} activa={item.activa}/>}
      </Panel> }) : <Panel><p className="text-sm text-muted-foreground">Todavía no hay anuncios publicados.</p></Panel>}
    </section>
  </PageShell>
}
