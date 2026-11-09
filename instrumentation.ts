declare global {
  // eslint-disable-next-line no-var
  var __vuelosArchiverInterval: ReturnType<typeof setInterval> | undefined
}

export async function register() {
  if (process.env.NODE_ENV !== 'development' || process.env.NEXT_RUNTIME === 'edge' || globalThis.__vuelosArchiverInterval) return
  const { archivarVuelosRealizados } = await import('@/lib/archivar-vuelos')
  globalThis.__vuelosArchiverInterval = setInterval(() => {
    void archivarVuelosRealizados().catch((error) => console.error('Error en archivado local de vuelos', error))
  }, 2 * 60 * 1000)
  globalThis.__vuelosArchiverInterval.unref?.()
}
