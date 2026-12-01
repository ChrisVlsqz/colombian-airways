import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { TarjetasManager } from '@/components/tarjetas-manager'
import { FinanzasTabs } from '@/components/finanzas-tabs'
import { buttonVariants } from '@/components/ui/button-variants'
import { db } from '@/lib/db'
import { tarjeta } from '@/lib/db/schema'
import { requerirUsuario } from '@/lib/session'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Mis tarjetas' }

export default async function TarjetasPage() {
  const usuario = await requerirUsuario(['cliente'])
  const tarjetas = await db.select({ id: tarjeta.idTarjeta, tipo: tarjeta.tipo, titular: tarjeta.titular, ultimosCuatro: tarjeta.ultimosCuatro, franquicia: tarjeta.franquicia, mes: tarjeta.mesVencimiento, anio: tarjeta.anioVencimiento })
    .from(tarjeta).where(eq(tarjeta.userId, usuario.id)).orderBy(desc(tarjeta.createdAt))
  return <PageShell titulo="Gestión financiera" descripcion="Administra tus tarjetas registradas para recargar saldo o pagar compras." ancho="max-w-4xl" acciones={<Link href="/gestion-financiera/saldo" className={cn(buttonVariants({ variant: 'outline' }))}>Ver saldo</Link>}>
    <FinanzasTabs active="tarjetas" />
    <Panel><TarjetasManager tarjetas={tarjetas}/></Panel>
  </PageShell>
}
