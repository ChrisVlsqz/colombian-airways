import { notFound, redirect } from 'next/navigation'
import { requerirUsuario } from '@/lib/session'

export const metadata = { title: 'Editar vuelo' }

export default async function EditarVueloAliasPage({ params }: { params: Promise<{ id: string }> }) {
  await requerirUsuario(['administrador'])
  const { id } = await params
  const idVuelo = Number(id)
  if (!Number.isSafeInteger(idVuelo) || idVuelo < 1) notFound()
  redirect(`/admin/vuelos/${idVuelo}`)
}
