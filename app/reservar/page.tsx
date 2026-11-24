import { redirect } from 'next/navigation'
import { obtenerIntencionReserva } from '@/lib/visitor-session'
export const metadata={title:'Continuar reserva'}
export default async function ContinuarReserva(){const intent=await obtenerIntencionReserva();if(!intent)redirect('/vuelos');redirect(`/${intent.accion==='COMPRAR'?'comprar':'reservar'}/${intent.vueloId}`)}
