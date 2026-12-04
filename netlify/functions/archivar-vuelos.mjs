export default async function archivarVuelos() {
  const siteUrl = process.env.URL
  const secret = process.env.CRON_SECRET

  if (!siteUrl || !secret) {
    throw new Error('Faltan las variables URL o CRON_SECRET para archivar vuelos.')
  }

  const response = await fetch(`${siteUrl}/api/cron/archivar-vuelos`, {
    headers: { authorization: `Bearer ${secret}` },
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Falló el archivado de vuelos (${response.status}): ${detail}`)
  }

  console.info('Resultado del archivado de vuelos:', await response.text())
}

export const config = {
  schedule: '*/5 * * * *',
}
