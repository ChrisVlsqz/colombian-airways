import { redirect } from 'next/navigation'
export const metadata={title:'Reservar tiquetes'}
export default async function Page({params}:{params:Promise<{vueloId:string}>}){const {vueloId}=await params;redirect(`/reservar/${vueloId}`)}
