import { obtenerTiquetesCheckinCliente, type ResultadoTiqueteCheckin } from '@/app/actions/reservas'
import { CheckinForm } from '@/components/checkin-form'
import { obtenerUsuarioActual } from '@/lib/session'

export const metadata = { title: 'Check-in' }

export default async function CheckinPage() {
  const user = await obtenerUsuarioActual()
  let tickets: ResultadoTiqueteCheckin[] = []
  if (user?.rol === 'cliente') tickets = await obtenerTiquetesCheckinCliente()
  return <CheckinForm cliente={user?.rol === 'cliente'} tiquetesCliente={tickets}/>
}
