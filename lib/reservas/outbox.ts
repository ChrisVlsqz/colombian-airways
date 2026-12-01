import 'server-only'
import { and,asc,eq,lt,sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '@/lib/db'
import { ciudad, notificacionCorreo, pasajero, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { enviarCorreoPasabordo, enviarNotificacionTransaccional } from '@/lib/smtp'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'

let procesando = false

export async function procesarNotificacionesCompra(){
 if(procesando)return
 procesando=true
 try {
  const pending=await db.select().from(notificacionCorreo).where(and(eq(notificacionCorreo.estado,'PENDIENTE'),lt(notificacionCorreo.intentos,5))).orderBy(asc(notificacionCorreo.createdAt)).limit(20)
  for(const row of pending){
   try{
    const marker = /Descarga tu pasabordo:.*\/api\/pasabordos\/(\d+)\?token=([a-f0-9]{64})/.exec(row.cuerpo)
    if (marker) {
      const destination = alias(ciudad, `outbox_destination_${marker[1]}`)
      const [boarding] = await db.select({ticket:tiquete,purchase:reservaCompra,passenger:pasajero,flight:vuelo,origin:ciudad.nombre,originZone:ciudad.zonaHoraria,destination:destination.nombre}).from(tiquete)
       .innerJoin(reservaCompra,eq(reservaCompra.idReservaCompra,tiquete.reservaCompraId)).innerJoin(pasajero,eq(pasajero.idPasajero,tiquete.pasajeroId)).innerJoin(vuelo,eq(vuelo.idVuelo,tiquete.vueloId)).innerJoin(ciudad,eq(ciudad.idCiudad,vuelo.idCiudadOrigen)).innerJoin(destination,eq(destination.idCiudad,vuelo.idCiudadDestino)).where(eq(tiquete.idTiquete,Number(marker[1]))).limit(1)
      if(!boarding || !boarding.ticket.checkinEn || boarding.ticket.pdfPasabordo !== marker[2]) throw new Error('El pasabordo ya no está disponible para envío.')
      const departure=convertirHoraLocalAInstante(`${boarding.flight.fechaSalida}T${boarding.flight.horaSalida.slice(0,5)}`,boarding.originZone)
      const salida=new Intl.DateTimeFormat('es-CO',{dateStyle:'full',timeStyle:'short',timeZone:boarding.originZone}).format(departure)
      await enviarCorreoPasabordo(row.destinatario,row.asunto,row.cuerpo,{pasajero:`${boarding.passenger.nombres} ${boarding.passenger.apellidos}`,documento:boarding.passenger.documento,codigoReserva:boarding.purchase.codigoReserva,codigoVuelo:boarding.flight.codigoVuelo,origen:boarding.origin,destino:boarding.destination,salida,clase:boarding.ticket.clase,silla:boarding.ticket.numeroSilla})
    } else await enviarNotificacionTransaccional(row.destinatario,row.asunto,row.cuerpo)
    await db.update(notificacionCorreo).set({estado:'ENVIADO',intentos:sql`${notificacionCorreo.intentos}+1`}).where(and(eq(notificacionCorreo.idNotificacion,row.idNotificacion),eq(notificacionCorreo.estado,'PENDIENTE')))
   }
   catch(error){const attempts=row.intentos+1;console.error('No fue posible enviar notificación transaccional',error);await db.update(notificacionCorreo).set({estado:attempts>=5?'FALLIDO':'PENDIENTE',intentos:attempts}).where(and(eq(notificacionCorreo.idNotificacion,row.idNotificacion),eq(notificacionCorreo.estado,'PENDIENTE')))}
  }
 } finally {
  procesando=false
 }
}
