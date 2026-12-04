declare global {
  // eslint-disable-next-line no-var
  var __vuelosArchiverInterval: ReturnType<typeof setInterval> | undefined
  // eslint-disable-next-line no-var
  var __reservasCleanupInterval: ReturnType<typeof setInterval> | undefined
  // eslint-disable-next-line no-var
  var __reservasOutboxInterval: ReturnType<typeof setInterval> | undefined
}

export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return
  const { archivarVuelosRealizados } = await import('@/lib/archivar-vuelos')
  try {
    await archivarVuelosRealizados()
  } catch (error) {
    console.error('Error al sincronizar estados de vuelos al iniciar', error)
  }
  const { liberarReservasVencidas } = await import('@/lib/reservas/planificador')
  try {
    await liberarReservasVencidas()
  } catch (error) {
    console.error('Error al liberar reservas vencidas al iniciar', error)
  }
  if (process.env.NODE_ENV !== 'development') return
  if (!globalThis.__vuelosArchiverInterval) {
    globalThis.__vuelosArchiverInterval = setInterval(() => {
      void archivarVuelosRealizados().catch((error: unknown) => console.error('Error en archivado local de vuelos', error))
    }, 2 * 60 * 1000)
    globalThis.__vuelosArchiverInterval.unref?.()
  }
  if (!globalThis.__reservasCleanupInterval) {
    const cleanup = () => {
      void liberarReservasVencidas().catch((error: unknown) => console.error('Error expirando reservas vencidas', error))
    }
    cleanup()
    globalThis.__reservasCleanupInterval = setInterval(() => {
      cleanup()
    }, 2 * 60 * 1000)
    globalThis.__reservasCleanupInterval.unref?.()
  }
  if (!globalThis.__reservasOutboxInterval) {
    const { procesarNotificacionesCompra } = await import('@/lib/reservas/outbox')
    void procesarNotificacionesCompra().catch((error: unknown) => console.error('Error procesando correo transaccional', error))
    globalThis.__reservasOutboxInterval = setInterval(() => {
      void procesarNotificacionesCompra().catch((error: unknown) => console.error('Error procesando correo transaccional', error))
    }, 60 * 1000)
    globalThis.__reservasOutboxInterval.unref?.()
  }
}
