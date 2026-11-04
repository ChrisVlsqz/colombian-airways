import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { obtenerUsuarioActual } from '@/lib/session'
import { suscripcionNoticias } from '@/lib/db/schema'
import { PageShell, Panel } from '@/components/page-shell'
import { SuscripcionControl } from '@/components/suscripcion-control'

export const metadata = { title: 'Noticias' }
export default async function NoticiasPage() {
  const usuario = await obtenerUsuarioActual()
  if (usuario?.rol === 'administrador' && usuario.debeCambiarContrasena) redirect('/perfil?cambiar-contrasena=1')
  let activa = false
  if (usuario) {
    const [s] = await db.select({ activa: suscripcionNoticias.activa }).from(suscripcionNoticias).where(eq(suscripcionNoticias.userId, usuario.id)).limit(1)
    activa = s?.activa ?? false
  }
  return <PageShell titulo="Noticias" descripcion="Recibe novedades y promociones de Colombian Airways.">
    <Panel className="flex flex-col gap-4"><h2 className="font-heading text-xl font-semibold">Suscripción a noticias</h2>
      {usuario?.rol === 'administrador' ? <button type="button" className="inline-flex w-fit rounded-md bg-primary px-4 py-2 text-primary-foreground">Agregar noticias</button> : usuario && usuario.rol !== 'root' ? <SuscripcionControl activa={activa}/> : usuario ? <p>La suscripción está disponible para clientes y administradores.</p> : <p><Link className="text-primary underline" href="/iniciar-sesion">Inicia sesión</Link> o <Link className="text-primary underline" href="/registro">regístrate</Link> para suscribirte.</p>}
      <p className="text-sm text-muted-foreground">Aún no hay promociones publicadas. Te mostraremos aquí las noticias vigentes.</p>
    </Panel>
  </PageShell>
}
