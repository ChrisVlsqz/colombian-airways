import { obtenerTiquetesCheckinCliente, type ResultadoTiqueteCheckin } from '@/app/actions/reservas'
import { CheckinForm } from '@/components/checkin-form'
import { CheckinVisitanteForm } from '@/components/checkin-visitante-form'
import { obtenerUsuarioActual } from '@/lib/session'
import { redirect } from 'next/navigation'

export const metadata = { title: 'Check-in' }

export default async function CheckinPage() {
  const user = await obtenerUsuarioActual()
  if (!user) return <CheckinVisitanteForm />
  if (user.rol !== 'cliente') redirect('/acceso-denegado')
  const tickets: ResultadoTiqueteCheckin[] = await obtenerTiquetesCheckinCliente()
  return <CheckinForm tiquetesCliente={tickets}/>
}
