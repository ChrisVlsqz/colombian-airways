import { redirect } from 'next/navigation'
import { requerirUsuario } from '@/lib/session'

export default async function GestionFinancieraPage() {
  await requerirUsuario(['cliente'])
  redirect('/gestion-financiera/saldo')
}
