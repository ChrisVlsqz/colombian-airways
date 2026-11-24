declare global {
  // eslint-disable-next-line no-var
  var __vuelosArchiverInterval: ReturnType<typeof setInterval> | undefined
  // eslint-disable-next-line no-var
  var __reservasCleanupInterval: ReturnType<typeof setInterval> | undefined
  // eslint-disable-next-line no-var
  var __reservasOutboxInterval: ReturnType<typeof setInterval> | undefined
}

export async function register() {
  if (process.env.NODE_ENV !== 'development' || process.env.NEXT_RUNTIME === 'edge') return
  const { archivarVuelosRealizados } = await import('@/lib/archivar-vuelos')
  if (!globalThis.__vuelosArchiverInterval) {
    globalThis.__vuelosArchiverInterval = setInterval(() => {
      void archivarVuelosRealizados().catch((error) => console.error('Error en archivado local de vuelos', error))
    }, 2 * 60 * 1000)
    globalThis.__vuelosArchiverInterval.unref?.()
  }
  if (!globalThis.__reservasCleanupInterval) {
    const { liberarCarritosVencidos } = await import('@/app/actions/reservas')
    const { liberarReservasVencidas } = await import('@/lib/reservas/planificador')
    const cleanup = () => {
      void liberarCarritosVencidos().catch((error) => console.error('Error liberando retenciones de carrito vencidas', error))
      void liberarReservasVencidas().catch((error) => console.error('Error expirando reservas vencidas', error))
    }
    cleanup()
    globalThis.__reservasCleanupInterval = setInterval(() => {
      cleanup()
    }, 2 * 60 * 1000)
    globalThis.__reservasCleanupInterval.unref?.()
  }
  if (!globalThis.__reservasOutboxInterval) {
    const { procesarNotificacionesCompra } = await import('@/lib/reservas/outbox')
    void procesarNotificacionesCompra().catch((error) => console.error('Error procesando correo transaccional', error))
    globalThis.__reservasOutboxInterval = setInterval(() => {
      void procesarNotificacionesCompra().catch((error) => console.error('Error procesando correo transaccional', error))
    }, 60 * 1000)
    globalThis.__reservasOutboxInterval.unref?.()
  }
}
