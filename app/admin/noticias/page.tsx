import { PageShell, Panel } from '@/components/page-shell'
import { requerirUsuario } from '@/lib/session'
import { listarNoticiasAdmin } from '@/app/actions/noticias'
import { AdminNoticiaForm, CambiarEstadoNoticiaButton } from '@/components/admin-noticias'
import { extraerContenidoNoticia } from '@/lib/noticias'
import { AdminNoticiasTabs } from '@/components/admin-noticias-tabs'
import { FormattedFlightDateTime, FormattedNewsText, FormattedTimestamp } from '@/components/formatted-flight-time'

export const metadata = { title: 'Administración de noticias' }

export default async function AdministrarNoticiasPage() {
  await requerirUsuario(['administrador'])
  const rows = await listarNoticiasAdmin()
  return <PageShell titulo="Administración de noticias" descripcion="Publica anuncios generales y consulta las noticias generadas por el sistema.">
    <AdminNoticiasTabs crear={<Panel><h2 className="mb-4 font-heading text-xl font-semibold">Crear noticia general</h2><AdminNoticiaForm/></Panel>} publicaciones={<section className="space-y-4"><h2 className="font-heading text-xl font-semibold">Publicaciones recientes</h2>
      {rows.length ? rows.map(({ noticia: item, fechaVuelo, horaVuelo, codigoVuelo }) => { const data = extraerContenidoNoticia(item.contenido); return <Panel key={item.idNoticia} className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="space-y-2">{data.imagen && <img src={data.imagen} alt={`Vista previa: ${item.titulo}`} className="h-36 w-full max-w-sm rounded-lg object-cover"/>}<div className="flex items-center gap-2"><h3 className="font-semibold">{item.titulo}</h3><span className="rounded-full bg-muted px-2 py-1 text-xs">{item.tipo}</span><span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-800">Publicada</span></div><p className="whitespace-pre-wrap text-sm"><FormattedNewsText text={data.contenido}/></p>{fechaVuelo && horaVuelo && <p className="text-xs text-muted-foreground">Vuelo {codigoVuelo} · salida <FormattedFlightDateTime date={fechaVuelo} time={horaVuelo}/></p>}<p className="text-xs text-muted-foreground">Publicada <FormattedTimestamp value={item.createdAt.toISOString()}/></p></div>
        <CambiarEstadoNoticiaButton id={item.idNoticia} activa={item.activa}/>
      </Panel> }) : <Panel><p className="text-sm text-muted-foreground">Todavía no hay anuncios publicados.</p></Panel>}
    </section>} />
  </PageShell>
}
