export default async function limpiarOperaciones() {
  const siteUrl = process.env.URL
  const secret = process.env.CRON_SECRET

  if (!siteUrl || !secret) {
    throw new Error('Faltan las variables URL o CRON_SECRET para ejecutar la limpieza de operaciones.')
  }

  const response = await fetch(`${siteUrl}/api/cron/limpieza-operaciones`, {
    headers: { authorization: `Bearer ${secret}` },
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Falló la limpieza de operaciones (${response.status}): ${detail}`)
  }

  console.info('Resultado de la limpieza de operaciones:', await response.text())
}

export const config = {
  schedule: '*/5 * * * *',
}
