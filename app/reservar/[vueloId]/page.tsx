import { OperacionPage } from '@/components/operacion-page'
export const metadata = { title: 'Reservar tiquetes' }
export default async function Page({ params, searchParams }: { params: Promise<{ vueloId: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ vueloId }, query] = await Promise.all([params, searchParams])
  return <OperacionPage vueloId={vueloId} error={query.error} />
}
