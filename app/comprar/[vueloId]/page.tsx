import { OperacionPage } from '@/components/operacion-page'
export const metadata={title:'Comprar tiquetes'}
export default async function Page({params}:{params:Promise<{vueloId:string}>}){const {vueloId}=await params;return <OperacionPage vueloId={vueloId} accion="COMPRAR"/>}
