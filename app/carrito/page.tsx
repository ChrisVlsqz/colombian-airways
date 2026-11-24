import Link from 'next/link'
import { and, asc, eq, gt } from 'drizzle-orm'
import { PageShell, Panel } from '@/components/page-shell'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { buttonVariants } from '@/components/ui/button'
import { db } from '@/lib/db'
import { carrito, itemCarrito, pasajero, vuelo } from '@/lib/db/schema'
import { cn } from '@/lib/utils'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Carrito de compras' }

export default async function CarritoPage() {
  const user = await requerirUsuario(['cliente'])
  const [cart] = await db.select().from(carrito)
    .where(and(eq(carrito.userId, user.id), eq(carrito.estado, 'EN_CURSO'), gt(carrito.retencionHasta, new Date())))
    .orderBy(asc(carrito.createdAt)).limit(1)
  const rows = cart
    ? await db.select({ code: vuelo.codigoVuelo, className: itemCarrito.clase, passenger: pasajero.nombres, tramo: itemCarrito.tramo })
      .from(itemCarrito)
      .innerJoin(vuelo, eq(vuelo.idVuelo, itemCarrito.vueloId))
      .innerJoin(pasajero, eq(pasajero.idPasajero, itemCarrito.pasajeroId))
      .where(eq(itemCarrito.carritoId, cart.idCarrito))
    : []

  return (
    <PageShell titulo="Carrito de compras" descripcion="Revisa los tiquetes retenidos antes de continuar al pago." ancho="max-w-4xl">
      <PurchaseStepper current={3} />
      {!cart || !rows.length ? (
        <Panel className="mx-auto max-w-xl py-12 text-center">
          <h2 className="font-heading text-2xl font-semibold">Tu carrito está vacío</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Cuando agregues tiquetes, podrás revisarlos aquí y continuar con el pago.</p>
          <Link href="/vuelos" className={cn(buttonVariants({ size: 'lg' }), 'mt-6')}>Explorar vuelos</Link>
        </Panel>
      ) : (
        <Panel className="space-y-5">
          <div>
            <h2 className="font-heading text-xl font-semibold">Tiquetes retenidos</h2>
            <p className="mt-1 text-sm text-muted-foreground">La retención vence el {cart.retencionHasta?.toLocaleString('es-CO', { timeZone: 'America/Bogota' })}. Completa el pago antes de esa hora.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead><tr className="border-b text-muted-foreground"><th className="pb-2 pr-4 font-medium">Vuelo</th><th className="pb-2 pr-4 font-medium">Viajero</th><th className="pb-2 pr-4 font-medium">Clase</th><th className="pb-2 font-medium">Trayecto</th></tr></thead>
              <tbody>{rows.map((item, index) => <tr key={`${item.code}-${item.passenger}-${item.tramo}-${index}`} className="border-b last:border-0"><td className="py-3 pr-4 font-medium">{item.code}</td><td className="py-3 pr-4">{item.passenger}</td><td className="py-3 pr-4">{item.className === 'PRIMERA' ? 'Primera clase' : 'Económica'}</td><td className="py-3">{item.tramo === 'IDA' ? 'Ida' : 'Regreso'}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <Link href="/vuelos" className={cn(buttonVariants({ variant: 'outline' }))}>Seguir buscando</Link>
            <Link href="/carrito/pago" className={cn(buttonVariants())}>Continuar al pago</Link>
          </div>
        </Panel>
      )}
    </PageShell>
  )
}
