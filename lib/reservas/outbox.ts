import 'server-only'
import { and,asc,eq,lt,sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { notificacionCorreo } from '@/lib/db/schema'
import { enviarNotificacionTransaccional } from '@/lib/smtp'

let procesando = false

export async function procesarNotificacionesCompra(){
 if(procesando)return
 procesando=true
 try {
  const pending=await db.select().from(notificacionCorreo).where(and(eq(notificacionCorreo.estado,'PENDIENTE'),lt(notificacionCorreo.intentos,5))).orderBy(asc(notificacionCorreo.createdAt)).limit(20)
  for(const row of pending){
   try{await enviarNotificacionTransaccional(row.destinatario,row.asunto,row.cuerpo);await db.update(notificacionCorreo).set({estado:'ENVIADO',intentos:sql`${notificacionCorreo.intentos}+1`}).where(and(eq(notificacionCorreo.idNotificacion,row.idNotificacion),eq(notificacionCorreo.estado,'PENDIENTE')))}
   catch(error){const attempts=row.intentos+1;console.error('No fue posible enviar notificación transaccional',error);await db.update(notificacionCorreo).set({estado:attempts>=5?'FALLIDO':'PENDIENTE',intentos:attempts}).where(and(eq(notificacionCorreo.idNotificacion,row.idNotificacion),eq(notificacionCorreo.estado,'PENDIENTE')))}
  }
 } finally {
  procesando=false
 }
}
