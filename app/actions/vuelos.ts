'use server'

import { and, asc, count, desc, eq, gt, gte, ilike, inArray, lte, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { carrito, ciudad, itemCarrito, noticia, notificacionCorreo, pasajero, promocion, reservaCompra, tiquete, vuelo } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { registrarAuditoriaAdmin } from '@/lib/auditoria-admin'
import { archivarVuelosRealizados as archivar } from '@/lib/archivar-vuelos'
import { liberarCuposPromocion } from '@/lib/reservas/operaciones'
import { obtenerUsuarioActual } from '@/lib/session'
import { formatearDuracionVuelo } from '@/lib/duracion'
import {
  convertirHoraLocalAInstante, convertirInstanteAHoraLocal, type CiudadRuta, esquemaProgramacionVuelo,
} from '@/lib/vuelos'

export type ResultadoVuelos = { success: boolean; message: string; codigo?: string }

function formDataComoObjeto(formData: FormData) {
  const values = Object.fromEntries(formData.entries())
  if (values.imagen === '') delete values.imagen
  return values
}

function errorDeValidacion(error: z.ZodError) {
  return error.issues[0]?.message ?? 'Revisa los datos del vuelo.'
}

async function validarAdministrador() {
  const actual = await obtenerUsuarioActual()
  if (!actual || actual.rol !== 'administrador' || actual.debeCambiarContrasena) {
    throw new Error('No tienes permiso para administrar vuelos.')
  }
  return actual
}

async function obtenerCiudades(origenId: number, destinoId: number) {
  const rows = await db.select().from(ciudad).where(inArray(ciudad.idCiudad, [origenId, destinoId]))
  const origen = rows.find((row) => row.idCiudad === origenId) as CiudadRuta | undefined
  const destino = rows.find((row) => row.idCiudad === destinoId) as CiudadRuta | undefined
  if (!origen || !destino) throw new Error('Selecciona ciudades del catálogo.')
  if (origen.idCiudad === destino.idCiudad) throw new Error('El origen y el destino deben ser distintos.')
  return { origen, destino }
}

function validarRuta(tipo: 'NACIONAL' | 'INTERNACIONAL', origen: CiudadRuta, destino: CiudadRuta, sentido: 'IDA' | 'REGRESO' = 'IDA') {
  if (tipo === 'NACIONAL') {
    if (!origen.esCapitalNacional || !destino.esCapitalNacional || origen.pais !== destino.pais) {
      throw new Error('Los vuelos nacionales deben conectar capitales del mismo país.')
    }
  } else if (sentido === 'IDA' ? (!origen.esOrigenInternacional || !destino.esDestinoInternacional) : (!origen.esDestinoInternacional || !destino.esOrigenInternacional)) {
    throw new Error('La ruta internacional no está autorizada en el catálogo de ciudades.')
  }
}

type DatosVuelo = z.infer<typeof esquemaProgramacionVuelo>

function datosSalida(fecha: string, hora: string, zona: string, duracion: number, zonaDestino: string) {
  const salidaLocal = `${fecha}T${hora}`
  const salidaInstante = convertirHoraLocalAInstante(salidaLocal, zona)
  if (salidaInstante <= new Date()) throw new Error('La fecha y hora de salida deben ser futuras para el origen seleccionado.')
  const llegada = convertirInstanteAHoraLocal(new Date(salidaInstante.getTime() + duracion * 60_000), zonaDestino)
  const [fechaLlegada, horaLlegada] = llegada.split('T')
  return { salidaInstante, fechaSalida: fecha, horaSalida: `${hora}:00`, fechaLlegada, horaLlegada: `${horaLlegada}:00` }
}

async function crearVueloTx(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], datos: DatosVuelo, ciudades: { origen: CiudadRuta; destino: CiudadRuta }, fecha: string, hora: string) {
  const salida = datosSalida(fecha, hora, ciudades.origen.zonaHoraria, datos.duracionMinutos, ciudades.destino.zonaHoraria)
  const capacidad = datos.tipo === 'NACIONAL' ? { capacidadPrimera: 25, capacidadEconomica: 125 } : { capacidadPrimera: 50, capacidadEconomica: 200 }
  const [fila] = await tx.insert(vuelo).values({
    codigoVuelo: `SGTA-PENDIENTE-${crypto.randomUUID()}`,
    idCiudadOrigen: ciudades.origen.idCiudad,
    idCiudadDestino: ciudades.destino.idCiudad,
    fechaSalida: salida.fechaSalida,
    horaSalida: salida.horaSalida,
    fechaLlegada: salida.fechaLlegada,
    horaLlegada: salida.horaLlegada,
    duracionMinutos: datos.duracionMinutos,
    costoPorPersona: datos.costoEconomica.toFixed(2),
    costoEconomica: datos.costoEconomica.toFixed(2),
    costoPrimera: datos.costoPrimera.toFixed(2),
    tipo: datos.tipo,
    estado: 'PROGRAMADO',
    ...capacidad,
    imagen: datos.imagen || null,
  }).returning({ id: vuelo.idVuelo })
  if (fila.id > 999999) throw new Error('Se agotó el rango de códigos consecutivos SGTA-XXXXXX.')
  const codigo = `SGTA-${String(fila.id).padStart(6, '0')}`
  await tx.update(vuelo).set({ codigoVuelo: codigo }).where(eq(vuelo.idVuelo, fila.id))
  const contenido = `${ciudades.origen.nombre} → ${ciudades.destino.nombre}. ${datos.tipo.toLowerCase()} · duración ${formatearDuracionVuelo(datos.duracionMinutos)} · económica COP ${datos.costoEconomica.toLocaleString('es-CO')} · primera clase COP ${datos.costoPrimera.toLocaleString('es-CO')}.`
  await tx.insert(noticia).values({ titulo: `Nuevo vuelo ${codigo}: ${ciudades.origen.nombre} a ${ciudades.destino.nombre}`, contenido, tipo: 'VUELO', idVuelo: fila.id })
  return { id: fila.id, codigo }
}

export async function programarVuelo(formData: FormData): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    const parsed = esquemaProgramacionVuelo.safeParse(formDataComoObjeto(formData))
    if (!parsed.success) return { success: false, message: errorDeValidacion(parsed.error) }
    const datos = parsed.data
    const ciudades = await obtenerCiudades(datos.idCiudadOrigen, datos.idCiudadDestino)
    validarRuta(datos.tipo, ciudades.origen, ciudades.destino, datos.sentido)
    const principal = await db.transaction((tx) => crearVueloTx(tx, datos, ciudades, datos.fechaSalida, datos.horaSalida))
    await registrarActividad(admin.id, 'VUELO_PROGRAMADO', principal.codigo)
    revalidatePath('/admin/vuelos'); revalidatePath('/noticias'); revalidatePath('/vuelos'); revalidatePath('/')
    await registrarAuditoriaAdmin({ admin, accion: 'CREAR', modulo: 'VUELOS', entidad: 'vuelo', registroId: principal.id, nuevos: { codigo: principal.codigo, tipo: datos.tipo, sentido: datos.sentido, origen: ciudades.origen.nombre, destino: ciudades.destino.nombre, fecha: datos.fechaSalida, hora: datos.horaSalida, imagen: datos.imagen ?? null } })
    return { success: true, message: `Vuelo programado: ${principal.codigo}.`, codigo: principal.codigo }
  } catch (error) {
    console.error('Error programando vuelo', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible programar el vuelo.' }
  }
}

async function obtenerVueloProgramadoFuturo(id: number) {
  const [row] = await db.select({ vuelo, zona: ciudad.zonaHoraria }).from(vuelo)
    .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).where(eq(vuelo.idVuelo, id)).limit(1)
  if (!row) throw new Error('No encontramos el vuelo solicitado.')
  if (row.vuelo.estado !== 'PROGRAMADO') throw new Error(`El vuelo está ${row.vuelo.estado.toLowerCase()} y no admite esta operación.`)
  const salida = convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zona)
  if (salida <= new Date()) throw new Error('El vuelo ya se realizó o la salida ya pasó.')
  return row.vuelo
}

export async function editarVuelo(formData: FormData): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    const id = Number(formData.get('idVuelo'))
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('El vuelo seleccionado no es válido.')
    const parsed = esquemaProgramacionVuelo.safeParse(formDataComoObjeto(formData))
    if (!parsed.success) return { success: false, message: errorDeValidacion(parsed.error) }
    const datos = parsed.data
    const anterior = await obtenerVueloProgramadoFuturo(id)
    const snapshotAnterior = { imagen: anterior.imagen, origen: anterior.idCiudadOrigen, destino: anterior.idCiudadDestino, fechaSalida: anterior.fechaSalida, horaSalida: anterior.horaSalida, duracionMinutos: anterior.duracionMinutos, costoEconomica: anterior.costoEconomica, costoPrimera: anterior.costoPrimera, tipo: anterior.tipo }
    const promocionesActivas = await db.select({ valor: promocion.valorPromocional, titulo: noticia.titulo }).from(promocion)
      .innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(eq(promocion.idVuelo, id), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0)))
    if (promocionesActivas.some((promo) => {
      const esPrimera = promo.titulo.startsWith('Promoción [CLASE=PRIMERA_CLASE]')
      const tarifaBase = esPrimera ? datos.costoPrimera : datos.costoEconomica
      return tarifaBase <= Number(promo.valor)
    })) {
      throw new Error('El nuevo costo debe ser mayor que las promociones activas. Ajusta o desactiva esas promociones antes de cambiar el precio base.')
    }
    const ciudades = await obtenerCiudades(datos.idCiudadOrigen, datos.idCiudadDestino)
    validarRuta(datos.tipo, ciudades.origen, ciudades.destino, datos.sentido)
    const salida = datosSalida(datos.fechaSalida, datos.horaSalida, ciudades.origen.zonaHoraria, datos.duracionMinutos, ciudades.destino.zonaHoraria)
    const vigencias = await db.select({ fecha: promocion.fechaExpiracion }).from(promocion)
      .where(and(eq(promocion.idVuelo, id), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0)))
    if (vigencias.some((promo) => promo.fecha.getTime() > salida.salidaInstante.getTime())) {
      throw new Error('La nueva salida quedaría antes del vencimiento de una promoción activa. Ajusta o desactiva las promociones primero.')
    }
    const capacidades = datos.tipo === 'NACIONAL' ? { capacidadPrimera: 25, capacidadEconomica: 125 } : { capacidadPrimera: 50, capacidadEconomica: 200 }
    await db.transaction(async (tx) => {
      const [bloqueado] = await tx.select({ id: vuelo.idVuelo }).from(vuelo)
        .where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO'))).for('update').limit(1)
      if (!bloqueado) throw new Error('El vuelo cambió de estado. Actualiza la página e inténtalo nuevamente.')
      const ventas = await tx.select({ id: tiquete.idTiquete }).from(tiquete)
        .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
        .where(and(eq(tiquete.vueloId, id), eq(tiquete.estado, 'ACTIVO'), eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')))
        .limit(1)
      if (ventas.length) throw new Error('No se puede editar el vuelo porque ya tiene tiquetes vendidos.')
      const reservas = await tx.selectDistinct({ id: reservaCompra.idReservaCompra }).from(reservaCompra)
        .innerJoin(tiquete, eq(tiquete.reservaCompraId, reservaCompra.idReservaCompra))
        .where(and(eq(tiquete.vueloId, id), eq(tiquete.estado, 'ACTIVO'), eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), gt(reservaCompra.venceEn, new Date())))
        .limit(1)
      if (reservas.length) throw new Error('No se puede editar el vuelo porque tiene reservas vigentes.')
      const [updated] = await tx.update(vuelo).set({
        idCiudadOrigen: ciudades.origen.idCiudad, idCiudadDestino: ciudades.destino.idCiudad,
        fechaSalida: salida.fechaSalida, horaSalida: salida.horaSalida,
        fechaLlegada: salida.fechaLlegada, horaLlegada: salida.horaLlegada,
        duracionMinutos: datos.duracionMinutos, costoPorPersona: datos.costoEconomica.toFixed(2), costoEconomica: datos.costoEconomica.toFixed(2), costoPrimera: datos.costoPrimera.toFixed(2),
        tipo: datos.tipo, imagen: datos.imagen || null, ...capacidades,
      }).where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO'))).returning({ id: vuelo.idVuelo })
      if (!updated) throw new Error('El vuelo cambió de estado. Actualiza la página e inténtalo nuevamente.')
      const contenido = `${ciudades.origen.nombre} → ${ciudades.destino.nombre}. ${datos.tipo.toLowerCase()} · duración ${formatearDuracionVuelo(datos.duracionMinutos)} · económica COP ${datos.costoEconomica.toLocaleString('es-CO')} · primera clase COP ${datos.costoPrimera.toLocaleString('es-CO')}.`
      await tx.update(noticia).set({ titulo: `Vuelo actualizado ${anterior.codigoVuelo}: ${ciudades.origen.nombre} a ${ciudades.destino.nombre}`, contenido })
        .where(and(eq(noticia.idVuelo, id), eq(noticia.tipo, 'VUELO')))
    })
    await registrarActividad(admin.id, 'VUELO_EDITADO', anterior.codigoVuelo)
    await registrarAuditoriaAdmin({ admin, accion: 'EDITAR', modulo: 'VUELOS', entidad: 'vuelo', registroId: id, anteriores: snapshotAnterior, nuevos: { imagen: datos.imagen ?? null, origen: ciudades.origen.idCiudad, destino: ciudades.destino.idCiudad, fechaSalida: salida.fechaSalida, horaSalida: salida.horaSalida, duracionMinutos: datos.duracionMinutos, costoEconomica: datos.costoEconomica, costoPrimera: datos.costoPrimera, tipo: datos.tipo } })
    revalidatePath('/admin/vuelos'); revalidatePath(`/admin/vuelos/${id}`); revalidatePath('/noticias'); revalidatePath('/vuelos')
    return { success: true, message: `El vuelo ${anterior.codigoVuelo} fue actualizado.` }
  } catch (error) {
    console.error('Error editando vuelo', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible editar el vuelo.' }
  }
}

export async function actualizarImagenVuelo(idVuelo: number, imagen: string): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    if (!Number.isSafeInteger(idVuelo) || idVuelo <= 0 || !/^\/api\/uploads\/vuelos\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(imagen)) throw new Error('Selecciona una imagen válida.')
    const [actual] = await db.select().from(vuelo).where(eq(vuelo.idVuelo, idVuelo)).limit(1)
    if (!actual || !['PROGRAMADO', 'REALIZADO'].includes(actual.estado)) throw new Error('No encontramos un vuelo que admita actualizar su imagen.')
    await db.update(vuelo).set({ imagen }).where(eq(vuelo.idVuelo, idVuelo))
    await registrarAuditoriaAdmin({ admin, accion: 'EDITAR_IMAGEN', modulo: 'VUELOS', entidad: 'imagen', registroId: idVuelo, anteriores: { imagen: actual.imagen }, nuevos: { imagen } })
    revalidatePath('/admin/vuelos'); revalidatePath(`/admin/vuelos/${idVuelo}`); revalidatePath('/vuelos')
    return { success: true, message: `Imagen del vuelo ${actual.codigoVuelo} actualizada.` }
  } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No fue posible actualizar la imagen.' } }
}

export async function cancelarVuelo(formData: FormData): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    const id = Number(formData.get('idVuelo'))
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('El vuelo seleccionado no es válido.')
    const actual = await obtenerVueloProgramadoFuturo(id)
    const ruta = await obtenerCiudades(actual.idCiudadOrigen, actual.idCiudadDestino)
    const conteos = await db.transaction(async (tx) => {
      const [bloqueado] = await tx.select({ id: vuelo.idVuelo }).from(vuelo)
        .where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO'))).for('update').limit(1)
      if (!bloqueado) throw new Error('El vuelo cambió de estado. Actualiza la página e inténtalo nuevamente.')
      const afectados = await tx.select({
        reservaId: reservaCompra.idReservaCompra,
        codigo: reservaCompra.codigoReserva,
        tipo: reservaCompra.tipo,
        estadoReserva: reservaCompra.estado,
        correo: pasajero.correo,
        nombre: pasajero.nombres,
        apellido: pasajero.apellidos,
      }).from(tiquete)
        .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
        .innerJoin(pasajero, eq(pasajero.idPasajero, tiquete.pasajeroId))
        .where(and(eq(tiquete.vueloId, id), eq(tiquete.estado, 'ACTIVO')))
      const [cambio] = await tx.update(vuelo).set({ estado: 'CANCELADO' })
        .where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO'))).returning({ id: vuelo.idVuelo })
      if (!cambio) throw new Error('El vuelo cambió de estado. Actualiza la página e inténtalo nuevamente.')
      await tx.update(noticia).set({ activa: false }).where(eq(noticia.idVuelo, id))
      await tx.update(promocion).set({ activa: false }).where(eq(promocion.idVuelo, id))
      const idsReservas = [...new Set(afectados
        .filter((row) => row.tipo === 'RESERVA' && row.estadoReserva === 'VIGENTE')
        .map((row) => row.reservaId))]
      for (const reservaId of idsReservas) {
        await liberarCuposPromocion(tx, reservaId)
        await tx.update(tiquete).set({ estado: 'CANCELADO' })
          .where(and(eq(tiquete.reservaCompraId, reservaId), eq(tiquete.estado, 'ACTIVO')))
        await tx.update(reservaCompra).set({ estado: 'CANCELADA' })
          .where(and(eq(reservaCompra.idReservaCompra, reservaId), eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE')))
      }
      const compras = new Map<string, { codigo: string; nombre: string }>()
      for (const row of afectados) {
        if (row.tipo !== 'COMPRA' || row.estadoReserva !== 'PAGADA') continue
        const key = `${row.codigo}:${row.correo.toLowerCase()}`
        if (!compras.has(key)) compras.set(key, { codigo: row.codigo, nombre: `${row.nombre} ${row.apellido}` })
      }
      for (const [key, compra] of compras) {
        const correo = key.slice(key.indexOf(':') + 1)
        await tx.insert(notificacionCorreo).values({
          destinatario: correo,
          asunto: `Vuelo cancelado ${actual.codigoVuelo}`,
          cuerpo: `Hola ${compra.nombre}. Te informamos que el vuelo ${actual.codigoVuelo} asociado a la compra ${compra.codigo} fue cancelado. Conserva tu código de compra. Para gestionar un reintegro o una reubicación, inicia sesión y escribe a soporte desde la sección Mensajes.`,
          estado: 'PENDIENTE',
          intentos: 0,
        })
      }
      await tx.insert(noticia).values({
        titulo: `Vuelo cancelado: ${actual.codigoVuelo}`,
        contenido: `Atención: el vuelo ${actual.codigoVuelo} con origen en ${ruta.origen.nombre} y destino a ${ruta.destino.nombre} ha sido cancelado.`,
        tipo: 'CANCELACION', idVuelo: id, activa: true,
      })
      return {
        tiquetesVendidos: afectados.filter((row) => row.tipo === 'COMPRA' && row.estadoReserva === 'PAGADA').length,
        reservasCanceladas: idsReservas.length,
        pasajerosNotificados: compras.size,
      }
    })
    await registrarActividad(admin.id, 'VUELO_CANCELADO', `${actual.codigoVuelo}; ${conteos.tiquetesVendidos} tiquetes vendidos; ${conteos.reservasCanceladas} reservas canceladas; ${conteos.pasajerosNotificados} pasajeros notificados`)
    await registrarAuditoriaAdmin({ admin, accion: 'CANCELAR', modulo: 'VUELOS', entidad: 'vuelo', registroId: id, anteriores: { estado: 'PROGRAMADO' }, nuevos: { estado: 'CANCELADO', codigo: actual.codigoVuelo } })
    revalidatePath('/admin/vuelos'); revalidatePath('/admin/vuelos/realizados'); revalidatePath('/noticias'); revalidatePath('/vuelos')
    revalidatePath('/mis-compras-y-reservas')
    return { success: true, message: `Vuelo ${actual.codigoVuelo} cancelado. ${conteos.tiquetesVendidos} tiquete(s) vendido(s), ${conteos.reservasCanceladas} reserva(s) cancelada(s) y ${conteos.pasajerosNotificados} pasajero(s) notificado(s).` }
  } catch (error) {
    console.error('Error cancelando vuelo', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible cancelar el vuelo.' }
  }
}

const esquemaPromocion = z.object({
  idVuelo: z.coerce.number().int().positive(),
  tipoClase: z.enum(['PRIMERA_CLASE', 'CLASE_ECONOMICA']),
  valorPromocional: z.coerce.number().finite().positive('La tarifa promocional debe ser mayor que cero.'),
  cuposCubiertos: z.coerce.number().int().positive('Indica al menos un cupo.'),
  vigenteHasta: z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una fecha y hora de expiración válidas.'),
})

export async function aplicarPromocion(formData: FormData): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    const parsed = esquemaPromocion.safeParse(Object.fromEntries(formData.entries()))
    if (!parsed.success) return { success: false, message: errorDeValidacion(parsed.error) }
    const d = parsed.data
    const promoHasta = convertirHoraLocalAInstante(d.vigenteHasta, 'America/Bogota')
    if (promoHasta <= new Date()) throw new Error('La expiración debe ser futura.')
    const promoId = await db.transaction(async (tx) => {
      const [locked] = await tx.select({ flight: vuelo, zone: ciudad.zonaHoraria }).from(vuelo)
        .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
        .where(eq(vuelo.idVuelo, d.idVuelo)).for('update').limit(1)
      if (!locked) throw new Error('No encontramos el vuelo solicitado.')
      const actual = locked.flight
      if (actual.estado !== 'PROGRAMADO') throw new Error(`El vuelo está ${actual.estado.toLowerCase()} y no admite promociones.`)
      const salidaExacta = convertirHoraLocalAInstante(`${actual.fechaSalida}T${actual.horaSalida.slice(0, 5)}`, locked.zone)
      if (salidaExacta <= new Date()) throw new Error('El vuelo ya se realizó o la salida ya pasó.')
      if (promoHasta > salidaExacta) throw new Error('La promoción debe vencer a más tardar en la fecha y hora de salida del vuelo.')

      const tarifaBase = d.tipoClase === 'PRIMERA_CLASE' ? Number(actual.costoPrimera) : Number(actual.costoEconomica)
      if (d.valorPromocional >= tarifaBase) throw new Error('La tarifa promocional debe ser menor que la tarifa vigente para esa clase.')

      const now = new Date()
      const promosActivas = await tx.select({ id: promocion.idPromocion, expira: promocion.fechaExpiracion, cupos: promocion.cuposDisponibles })
        .from(promocion).where(and(eq(promocion.idVuelo, d.idVuelo), eq(promocion.activa, true))).for('update')
      const vencidas = promosActivas.filter((promo) => promo.expira <= now || promo.cupos <= 0)
      for (const expired of vencidas) {
        await tx.update(promocion).set({ activa: false }).where(eq(promocion.idPromocion, expired.id))
        await tx.update(noticia).set({ activa: false }).where(eq(noticia.idPromocion, expired.id))
      }
      if (promosActivas.some((promo) => promo.expira > now && promo.cupos > 0)) {
        throw new Error('Este vuelo ya tiene una promoción activa. Desactívala antes de publicar otra.')
      }

      const claseTicket = d.tipoClase === 'PRIMERA_CLASE' ? 'PRIMERA' : 'ECONOMICA'
      const capacidad = d.tipoClase === 'PRIMERA_CLASE' ? actual.capacidadPrimera : actual.capacidadEconomica
      const reservaQueOcupaCupo = or(
        and(eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')),
        and(eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), gt(reservaCompra.venceEn, now)),
      )!
      const [vendidos] = await tx.select({ total: count() }).from(tiquete)
        .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
        .where(and(eq(tiquete.vueloId, d.idVuelo), eq(tiquete.clase, claseTicket), eq(tiquete.estado, 'ACTIVO'), reservaQueOcupaCupo))
      const [retenidos] = await tx.select({ total: count() }).from(itemCarrito).innerJoin(carrito, eq(carrito.idCarrito, itemCarrito.carritoId))
        .where(and(eq(itemCarrito.vueloId, d.idVuelo), eq(itemCarrito.clase, claseTicket), eq(carrito.estado, 'EN_CURSO'), gt(carrito.retencionHasta, now)))
      const disponibles = Math.max(0, capacidad - Number(vendidos?.total ?? 0) - Number(retenidos?.total ?? 0))
      if (d.cuposCubiertos > disponibles) throw new Error(`Solo hay ${disponibles} cupo(s) libres en esta clase para promocionar.`)

      const ruta = await obtenerCiudades(actual.idCiudadOrigen, actual.idCiudadDestino)
      const prefijo = `Promoción [CLASE=${d.tipoClase}]`
      const contenido = `${ruta.origen.nombre} → ${ruta.destino.nombre}. Vuelo ${actual.codigoVuelo}. ${d.cuposCubiertos} cupos de ${d.tipoClase === 'PRIMERA_CLASE' ? 'primera clase' : 'clase económica'} a COP ${d.valorPromocional.toLocaleString('es-CO')}.`
      const [promo] = await tx.insert(promocion).values({ idVuelo: d.idVuelo, valorPromocional: d.valorPromocional.toFixed(2), cuposCubiertos: d.cuposCubiertos, cuposDisponibles: d.cuposCubiertos, fechaExpiracion: promoHasta }).returning({ id: promocion.idPromocion })
      await tx.insert(noticia).values({ titulo: `${prefijo} · ${actual.codigoVuelo}`, contenido, tipo: 'PROMOCION', idVuelo: d.idVuelo, idPromocion: promo.id })
      return promo.id
    })
    await registrarActividad(admin.id, 'PROMOCION_APLICADA', `Vuelo ${d.idVuelo}; promoción ${promoId}; ${d.cuposCubiertos}; ${d.tipoClase}`)
    revalidatePath('/admin/vuelos'); revalidatePath(`/admin/vuelos/${d.idVuelo}/promocion`); revalidatePath('/noticias'); revalidatePath('/vuelos')
    return { success: true, message: 'La promoción se publicó para los cupos disponibles seleccionados.' }
  } catch (error) {
    console.error('Error aplicando promoción', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible aplicar la promoción.' }
  }
}

const esquemaDesactivarPromocion = z.object({
  idVuelo: z.coerce.number().int().positive(),
  idPromocion: z.coerce.number().int().positive(),
})

export async function desactivarPromocion(formData: FormData): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    const parsed = esquemaDesactivarPromocion.safeParse(Object.fromEntries(formData.entries()))
    if (!parsed.success) return { success: false, message: errorDeValidacion(parsed.error) }
    const { idVuelo, idPromocion } = parsed.data
    const result = await db.transaction(async (tx) => {
      const [flight] = await tx.select({ id: vuelo.idVuelo }).from(vuelo)
        .where(eq(vuelo.idVuelo, idVuelo)).for('update').limit(1)
      if (!flight) throw new Error('No encontramos el vuelo solicitado.')
      const [current] = await tx.select({ id: promocion.idPromocion, active: promocion.activa })
        .from(promocion).where(and(eq(promocion.idPromocion, idPromocion), eq(promocion.idVuelo, idVuelo))).for('update').limit(1)
      if (!current || !current.active) throw new Error('La promoción ya no está activa.')
      await tx.update(promocion).set({ activa: false }).where(eq(promocion.idPromocion, idPromocion))
      await tx.update(noticia).set({ activa: false }).where(eq(noticia.idPromocion, idPromocion))
      return idPromocion
    })
    await registrarActividad(admin.id, 'PROMOCION_DESACTIVADA', `Vuelo ${idVuelo}; promoción ${result}`)
    revalidatePath('/admin/vuelos'); revalidatePath(`/admin/vuelos/${idVuelo}/promocion`); revalidatePath('/noticias'); revalidatePath('/vuelos')
    return { success: true, message: 'Promoción desactivada. Los cupos libres volverán a ofrecerse con la tarifa base; los tiquetes emitidos conservan el valor pagado.' }
  } catch (error) {
    console.error('Error desactivando promoción', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible desactivar la promoción.' }
  }
}

export async function archivarVuelosRealizados(secret: string): Promise<number> {
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) throw new Error('Acceso denegado.')
  return archivar()
}

export async function vuelosProgramados(filters: { codigo?: string; origen?: string; destino?: string; desde?: string; hasta?: string; estado?: string; tipo?: string; pagina?: string } = {}) {
  await validarAdministrador()
  const destino = alias(ciudad, 'destino_ciudad')
  const condiciones = [inArray(vuelo.estado, ['PROGRAMADO', 'CANCELADO'])]
  if (filters.codigo?.trim()) condiciones.push(ilike(vuelo.codigoVuelo, `%${filters.codigo.trim()}%`))
  if (filters.origen?.trim()) condiciones.push(ilike(ciudad.nombre, `%${filters.origen.trim()}%`))
  if (filters.destino?.trim()) condiciones.push(ilike(destino.nombre, `%${filters.destino.trim()}%`))
  if (filters.desde && /^\d{4}-\d{2}-\d{2}$/.test(filters.desde)) condiciones.push(gte(vuelo.fechaSalida, filters.desde))
  if (filters.hasta && /^\d{4}-\d{2}-\d{2}$/.test(filters.hasta)) condiciones.push(lte(vuelo.fechaSalida, filters.hasta))
  if (['PROGRAMADO', 'CANCELADO'].includes(filters.estado ?? '')) condiciones.push(eq(vuelo.estado, filters.estado!))
  if (['NACIONAL', 'INTERNACIONAL'].includes(filters.tipo ?? '')) condiciones.push(eq(vuelo.tipo, filters.tipo!))
  const pagina = Math.max(1, Number.parseInt(filters.pagina ?? '1', 10) || 1)
  const [rows, totalRows] = await Promise.all([db.select({ vuelo, origen: ciudad.nombre, destino: destino.nombre, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destino.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(...condiciones))
    .orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)).limit(50).offset((pagina - 1) * 50),
    db.select({ total: count() }).from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino)).where(and(...condiciones))])
  return { rows, total: Number(totalRows[0]?.total ?? 0), pagina, porPagina: 50 }
}

export async function conteosDeEdicionVuelos(idsVuelo: number[]) {
  await validarAdministrador()
  const ids = [...new Set(idsVuelo.filter((id) => Number.isSafeInteger(id) && id > 0))]
  const conteos = Object.fromEntries(ids.map((id) => [id, { vendidos: 0, reservasVigentes: 0 }]))
  if (!ids.length) return conteos

  const [ventas, reservas] = await Promise.all([
    db.select({ idVuelo: tiquete.vueloId, total: count() }).from(tiquete)
      .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
      .where(and(inArray(tiquete.vueloId, ids), eq(tiquete.estado, 'ACTIVO'), eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')))
      .groupBy(tiquete.vueloId),
    db.selectDistinct({ idVuelo: tiquete.vueloId, idReserva: reservaCompra.idReservaCompra }).from(tiquete)
      .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
      .where(and(inArray(tiquete.vueloId, ids), eq(tiquete.estado, 'ACTIVO'), eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), gt(reservaCompra.venceEn, new Date()))),
  ])
  for (const venta of ventas) conteos[venta.idVuelo].vendidos = Number(venta.total)
  for (const reserva of reservas) conteos[reserva.idVuelo].reservasVigentes += 1
  return conteos
}

export async function listaCiudadesActivas() {
  await validarAdministrador()
  return db.select().from(ciudad).orderBy(asc(ciudad.nombre))
}

export async function buscarVuelosRealizados(filters: { codigo?: string; fecha?: string; desde?: string; hasta?: string; origen?: string; destino?: string; pagina?: string }) {
  await validarAdministrador()
  const destino = alias(ciudad, 'destino_ciudad')
  const condiciones = [eq(vuelo.estado, 'REALIZADO')]
  if (filters.codigo?.trim()) condiciones.push(ilike(vuelo.codigoVuelo, `%${filters.codigo.trim()}%`))
  if (filters.fecha && /^\d{4}-\d{2}-\d{2}$/.test(filters.fecha)) condiciones.push(eq(vuelo.fechaSalida, filters.fecha))
  if (filters.desde && /^\d{4}-\d{2}-\d{2}$/.test(filters.desde)) condiciones.push(gte(vuelo.fechaSalida, filters.desde))
  if (filters.hasta && /^\d{4}-\d{2}-\d{2}$/.test(filters.hasta)) condiciones.push(lte(vuelo.fechaSalida, filters.hasta))
  if (filters.origen?.trim()) condiciones.push(ilike(ciudad.nombre, `%${filters.origen.trim()}%`))
  if (filters.destino?.trim()) condiciones.push(ilike(destino.nombre, `%${filters.destino.trim()}%`))
  const pagina = Math.max(1, Number.parseInt(filters.pagina ?? '1', 10) || 1)
  const [rows, totalRows] = await Promise.all([db.select({ vuelo, origen: ciudad.nombre, destino: destino.nombre, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destino.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(...condiciones)).orderBy(desc(vuelo.archivadoEn), desc(vuelo.fechaSalida), desc(vuelo.horaSalida)).limit(50).offset((pagina - 1) * 50),
    db.select({ total: count() }).from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino)).where(and(...condiciones))])
  return { rows, total: Number(totalRows[0]?.total ?? 0), pagina, porPagina: 50 }
}

export async function disponibilidadParaPromocion(idVuelo: number) {
  await validarAdministrador()
  const actual = await obtenerVueloProgramadoFuturo(idVuelo)
  const clases = [{ valor: 'PRIMERA_CLASE', nombre: 'Primera clase', capacidad: actual.capacidadPrimera }, { valor: 'CLASE_ECONOMICA', nombre: 'Clase económica', capacidad: actual.capacidadEconomica }]
  return Promise.all(clases.map(async (clase) => {
    const claseTicket = clase.valor === 'PRIMERA_CLASE' ? 'PRIMERA' : 'ECONOMICA'
    const now = new Date()
    const reservaQueOcupaCupo = or(
      and(eq(reservaCompra.tipo, 'COMPRA'), eq(reservaCompra.estado, 'PAGADA')),
      and(eq(reservaCompra.tipo, 'RESERVA'), eq(reservaCompra.estado, 'VIGENTE'), gt(reservaCompra.venceEn, now)),
    )!
    const [vendidos] = await db.select({ total: count() }).from(tiquete)
      .innerJoin(reservaCompra, eq(reservaCompra.idReservaCompra, tiquete.reservaCompraId))
      .where(and(eq(tiquete.vueloId, idVuelo), eq(tiquete.clase, claseTicket), eq(tiquete.estado, 'ACTIVO'), reservaQueOcupaCupo))
    const [retenidos] = await db.select({ total: count() }).from(itemCarrito).innerJoin(carrito, eq(carrito.idCarrito, itemCarrito.carritoId))
      .where(and(eq(itemCarrito.vueloId, idVuelo), eq(itemCarrito.clase, claseTicket), eq(carrito.estado, 'EN_CURSO'), gt(carrito.retencionHasta, new Date())))
    return { valor: clase.valor, nombre: clase.nombre, disponibles: Math.max(0, clase.capacidad - Number(vendidos?.total ?? 0) - Number(retenidos?.total ?? 0)) }
  }))
}
