import Link from 'next/link'
import { and, asc, eq, gt } from 'drizzle-orm'
import { CarritoCheckout } from '@/components/carrito-checkout'
import { PageShell, Panel } from '@/components/page-shell'
import { PurchaseStepper } from '@/components/purchase-stepper'
import { buttonVariants } from '@/components/ui/button'
import { db } from '@/lib/db'
import { carrito, cuentaFinanciera, itemCarrito, pasajero, tarjeta, vuelo } from '@/lib/db/schema'
import { cn } from '@/lib/utils'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Pago de la compra' }

export default async function PagoCarritoPage() {
  const user = await requerirUsuario(['cliente'])
  const [cart] = await db.select().from(carrito)
    .where(and(eq(carrito.userId, user.id), eq(carrito.estado, 'EN_CURSO'), gt(carrito.retencionHasta, new Date())))
    .orderBy(asc(carrito.createdAt)).limit(1)
  if (!cart) {
    return (
      <PageShell titulo="Pago de la compra" descripcion="Elige cómo quieres pagar tus tiquetes." ancho="max-w-4xl">
        <PurchaseStepper current={4} />
        <Panel className="text-center">
          <h2 className="font-heading text-xl font-semibold">Tu carrito está vacío o la retención venció</h2>
          <p className="mt-2 text-sm text-muted-foreground">Vuelve a buscar los vuelos para iniciar una nueva compra.</p>
          <Link href="/vuelos" className={cn(buttonVariants(), 'mt-5')}>Explorar vuelos</Link>
        </Panel>
      </PageShell>
    )
  }

  const [items, cards, [wallet]] = await Promise.all([
    db.select({ code: vuelo.codigoVuelo, className: itemCarrito.clase, passenger: pasajero.nombres, tramo: itemCarrito.tramo })
      .from(itemCarrito)
      .innerJoin(vuelo, eq(vuelo.idVuelo, itemCarrito.vueloId))
      .innerJoin(pasajero, eq(pasajero.idPasajero, itemCarrito.pasajeroId))
      .where(eq(itemCarrito.carritoId, cart.idCarrito)).orderBy(asc(itemCarrito.idItem)),
    db.select({ id: tarjeta.idTarjeta, tipo: tarjeta.tipo, franquicia: tarjeta.franquicia, ultimosCuatro: tarjeta.ultimosCuatro })
      .from(tarjeta).where(eq(tarjeta.userId, user.id)),
    db.select({ saldo: cuentaFinanciera.saldo }).from(cuentaFinanciera).where(eq(cuentaFinanciera.userId, user.id)).limit(1),
  ])

  return (
    <PageShell titulo="Pago de la compra" descripcion="Elige un medio de pago seguro para completar la compra." ancho="max-w-4xl">
      <PurchaseStepper current={4} />
      {items.length ? (
        <Panel><CarritoCheckout expiresAt={cart.retencionHasta!.toISOString()} tarjetas={cards} items={items} saldo={Number(wallet?.saldo ?? 0)} /></Panel>
      ) : (
        <Panel className="text-center">
          <h2 className="font-heading text-xl font-semibold">No hay tiquetes en este carrito</h2>
          <p className="mt-2 text-sm text-muted-foreground">Vuelve a buscar vuelos para iniciar una nueva compra.</p>
          <Link href="/vuelos" className={cn(buttonVariants(), 'mt-5')}>Explorar vuelos</Link>
        </Panel>
      )}
    </PageShell>
  )
}
