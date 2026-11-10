'use server'

import { and, asc, desc, eq, gt, ilike, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ciudad, noticia, promocion, vuelo } from '@/lib/db/schema'
import { registrarActividad } from '@/lib/actividad'
import { archivarVuelosRealizados as archivar } from '@/lib/archivar-vuelos'
import { obtenerUsuarioActual } from '@/lib/session'
import {
  convertirHoraLocalAInstante, convertirInstanteAHoraLocal, type CiudadRuta, esquemaProgramacionVuelo,
} from '@/lib/vuelos'

export type ResultadoVuelos = { success: boolean; message: string; codigo?: string }

function formDataComoObjeto(formData: FormData) {
  const values = Object.fromEntries(formData.entries())
  for (const key of ['fechaRegreso', 'horaRegreso', 'imagen']) if (values[key] === '') delete values[key]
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

function validarRuta(tipo: 'NACIONAL' | 'INTERNACIONAL', origen: CiudadRuta, destino: CiudadRuta) {
  if (tipo === 'NACIONAL') {
    if (!origen.esCapitalNacional || !destino.esCapitalNacional || origen.pais !== destino.pais) {
      throw new Error('Los vuelos nacionales deben conectar capitales del mismo país.')
    }
  } else if (!origen.esOrigenInternacional || !destino.esDestinoInternacional) {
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
  const contenido = `${ciudades.origen.nombre} → ${ciudades.destino.nombre}. ${datos.tipo.toLowerCase()} · duración ${datos.duracionMinutos} minutos · económica COP ${datos.costoEconomica.toLocaleString('es-CO')} · primera clase COP ${datos.costoPrimera.toLocaleString('es-CO')}.`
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
    validarRuta(datos.tipo, ciudades.origen, ciudades.destino)
    let regreso: { origen: CiudadRuta; destino: CiudadRuta } | null = null
    if (datos.programarRegreso) {
      if (datos.tipo !== 'INTERNACIONAL') throw new Error('El regreso invertido solo está disponible en vuelos internacionales.')
      if (!datos.fechaRegreso || !datos.horaRegreso) throw new Error('Indica la fecha y hora del regreso.')
      regreso = { origen: ciudades.destino, destino: ciudades.origen }
    }
    const codigos = await db.transaction(async (tx) => {
      const ida = await crearVueloTx(tx, datos, ciudades, datos.fechaSalida, datos.horaSalida)
      const vuelta = regreso ? await crearVueloTx(tx, datos, regreso, datos.fechaRegreso!, datos.horaRegreso!) : null
      return { ida, vuelta }
    })
    await registrarActividad(admin.id, 'VUELO_PROGRAMADO', `${codigos.ida.codigo}${codigos.vuelta ? `; regreso ${codigos.vuelta.codigo}` : ''}`)
    revalidatePath('/admin/vuelos'); revalidatePath('/noticias'); revalidatePath('/vuelos'); revalidatePath('/')
    return { success: true, message: codigos.vuelta ? `Vuelos programados: ${codigos.ida.codigo} y ${codigos.vuelta.codigo}.` : `Vuelo programado: ${codigos.ida.codigo}.`, codigo: codigos.ida.codigo }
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
    validarRuta(datos.tipo, ciudades.origen, ciudades.destino)
    const salida = datosSalida(datos.fechaSalida, datos.horaSalida, ciudades.origen.zonaHoraria, datos.duracionMinutos, ciudades.destino.zonaHoraria)
    const vigencias = await db.select({ fecha: promocion.fechaExpiracion }).from(promocion)
      .where(and(eq(promocion.idVuelo, id), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0)))
    if (vigencias.some((promo) => promo.fecha.getTime() > salida.salidaInstante.getTime())) {
      throw new Error('La nueva salida quedaría antes del vencimiento de una promoción activa. Ajusta o desactiva las promociones primero.')
    }
    const capacidades = datos.tipo === 'NACIONAL' ? { capacidadPrimera: 25, capacidadEconomica: 125 } : { capacidadPrimera: 50, capacidadEconomica: 200 }
    await db.transaction(async (tx) => {
      const [updated] = await tx.update(vuelo).set({
        idCiudadOrigen: ciudades.origen.idCiudad, idCiudadDestino: ciudades.destino.idCiudad,
        fechaSalida: salida.fechaSalida, horaSalida: salida.horaSalida,
        fechaLlegada: salida.fechaLlegada, horaLlegada: salida.horaLlegada,
        duracionMinutos: datos.duracionMinutos, costoPorPersona: datos.costoEconomica.toFixed(2), costoEconomica: datos.costoEconomica.toFixed(2), costoPrimera: datos.costoPrimera.toFixed(2),
        tipo: datos.tipo, imagen: datos.imagen || null, ...capacidades,
      }).where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO'))).returning({ id: vuelo.idVuelo })
      if (!updated) throw new Error('El vuelo cambió de estado. Actualiza la página e inténtalo nuevamente.')
      const contenido = `${ciudades.origen.nombre} → ${ciudades.destino.nombre}. ${datos.tipo.toLowerCase()} · duración ${datos.duracionMinutos} minutos · económica COP ${datos.costoEconomica.toLocaleString('es-CO')} · primera clase COP ${datos.costoPrimera.toLocaleString('es-CO')}.`
      await tx.update(noticia).set({ titulo: `Vuelo actualizado ${anterior.codigoVuelo}: ${ciudades.origen.nombre} a ${ciudades.destino.nombre}`, contenido })
        .where(and(eq(noticia.idVuelo, id), eq(noticia.tipo, 'VUELO')))
    })
    await registrarActividad(admin.id, 'VUELO_EDITADO', anterior.codigoVuelo)
    revalidatePath('/admin/vuelos'); revalidatePath(`/admin/vuelos/${id}`); revalidatePath('/noticias'); revalidatePath('/vuelos')
    return { success: true, message: `El vuelo ${anterior.codigoVuelo} fue actualizado.` }
  } catch (error) {
    console.error('Error editando vuelo', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible editar el vuelo.' }
  }
}

export async function cancelarVuelo(formData: FormData): Promise<ResultadoVuelos> {
  try {
    const admin = await validarAdministrador()
    const id = Number(formData.get('idVuelo'))
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('El vuelo seleccionado no es válido.')
    const actual = await obtenerVueloProgramadoFuturo(id)
    const ruta = await obtenerCiudades(actual.idCiudadOrigen, actual.idCiudadDestino)
    await db.transaction(async (tx) => {
      const [cambio] = await tx.update(vuelo).set({ estado: 'CANCELADO' })
        .where(and(eq(vuelo.idVuelo, id), eq(vuelo.estado, 'PROGRAMADO'))).returning({ id: vuelo.idVuelo })
      if (!cambio) throw new Error('El vuelo cambió de estado. Actualiza la página e inténtalo nuevamente.')
      await tx.update(noticia).set({ activa: false }).where(eq(noticia.idVuelo, id))
      await tx.insert(noticia).values({
        titulo: `Vuelo cancelado: ${actual.codigoVuelo}`,
        contenido: `Atención: el vuelo ${actual.codigoVuelo} con origen en ${ruta.origen.nombre} y destino a ${ruta.destino.nombre} ha sido cancelado.`,
        tipo: 'CANCELACION', idVuelo: id, activa: true,
      })
    })
    await registrarActividad(admin.id, 'VUELO_CANCELADO', actual.codigoVuelo)
    revalidatePath('/admin/vuelos'); revalidatePath('/admin/vuelos/realizados'); revalidatePath('/noticias'); revalidatePath('/vuelos')
    return { success: true, message: `Vuelo ${actual.codigoVuelo} cancelado. La gestión de reservas, tiquetes y notificaciones a pasajeros estará disponible cuando esas tablas existan en la base de datos.` }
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
    const actual = await obtenerVueloProgramadoFuturo(d.idVuelo)
    const tarifaBase = d.tipoClase === 'PRIMERA_CLASE' ? Number(actual.costoPrimera) : Number(actual.costoEconomica)
    if (d.valorPromocional >= tarifaBase) throw new Error('La tarifa promocional debe ser menor que la tarifa vigente para esa clase.')
    const promoHasta = convertirHoraLocalAInstante(d.vigenteHasta, 'America/Bogota')
    if (promoHasta <= new Date()) throw new Error('La expiración debe ser futura.')
    const ruta = await obtenerCiudades(actual.idCiudadOrigen, actual.idCiudadDestino)
    const salidaExacta = convertirHoraLocalAInstante(`${actual.fechaSalida}T${actual.horaSalida.slice(0, 5)}`, ruta.origen.zonaHoraria)
    if (promoHasta > salidaExacta) throw new Error('La promoción debe vencer a más tardar en la fecha y hora de salida del vuelo.')
    const capacidad = d.tipoClase === 'PRIMERA_CLASE' ? actual.capacidadPrimera : actual.capacidadEconomica
    const promociones = await db.select({ cupos: promocion.cuposDisponibles }).from(promocion)
      .where(and(eq(promocion.idVuelo, d.idVuelo), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date())))
    const clasePrefix = `Promoción [CLASE=${d.tipoClase}]`
    const noticiasPromo = await db.select({ title: noticia.titulo, promo: noticia.idPromocion }).from(noticia)
      .where(and(eq(noticia.idVuelo, d.idVuelo), eq(noticia.tipo, 'PROMOCION')))
    const idsClase = new Set(noticiasPromo.filter((n) => n.title.startsWith(clasePrefix) && n.promo).map((n) => n.promo!))
    const usadosClase = await db.select({ cupos: promocion.cuposDisponibles }).from(promocion)
      .where(and(inArray(promocion.idPromocion, idsClase.size ? [...idsClase] : [-1]), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date())))
    const restantes = capacidad - usadosClase.reduce((sum, p) => sum + p.cupos, 0)
    if (d.cuposCubiertos > restantes) throw new Error(`Solo quedan ${Math.max(0, restantes)} cupos de esta clase para promocionar.`)
    const contenido = `${ruta.origen.nombre} → ${ruta.destino.nombre}. Vuelo ${actual.codigoVuelo}. ${d.cuposCubiertos} cupos de ${d.tipoClase === 'PRIMERA_CLASE' ? 'primera clase' : 'clase económica'} a COP ${d.valorPromocional.toLocaleString('es-CO')}.`
    await db.transaction(async (tx) => {
      const [promo] = await tx.insert(promocion).values({ idVuelo: d.idVuelo, valorPromocional: d.valorPromocional.toFixed(2), cuposCubiertos: d.cuposCubiertos, cuposDisponibles: d.cuposCubiertos, fechaExpiracion: promoHasta }).returning({ id: promocion.idPromocion })
      await tx.insert(noticia).values({ titulo: `${clasePrefix} · ${actual.codigoVuelo}`, contenido, tipo: 'PROMOCION', idVuelo: d.idVuelo, idPromocion: promo.id })
    })
    await registrarActividad(admin.id, 'PROMOCION_APLICADA', `${actual.codigoVuelo}; ${d.cuposCubiertos}; ${d.tipoClase}`)
    revalidatePath('/admin/vuelos'); revalidatePath('/noticias'); revalidatePath('/vuelos')
    return { success: true, message: 'La promoción se publicó para los cupos disponibles seleccionados.' }
  } catch (error) {
    console.error('Error aplicando promoción', error)
    return { success: false, message: error instanceof Error ? error.message : 'No fue posible aplicar la promoción.' }
  }
}

export async function archivarVuelosRealizados(secret: string): Promise<number> {
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) throw new Error('Acceso denegado.')
  return archivar()
}

export async function vuelosProgramados(limit = 100) {
  await validarAdministrador()
  const destino = alias(ciudad, 'destino_ciudad')
  return db.select({ vuelo, origen: ciudad.nombre, destino: destino.nombre, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destino.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
    .innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(inArray(vuelo.estado, ['PROGRAMADO', 'CANCELADO']))
    .orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)).limit(Math.min(200, Math.max(1, limit)))
}

export async function listaCiudadesActivas() {
  await validarAdministrador()
  return db.select().from(ciudad).orderBy(asc(ciudad.nombre))
}

export async function buscarVuelosRealizados(filters: { codigo?: string; fecha?: string; origen?: string; destino?: string }) {
  await validarAdministrador()
  const destino = alias(ciudad, 'destino_ciudad')
  const condiciones = [eq(vuelo.estado, 'REALIZADO')]
  if (filters.codigo?.trim()) condiciones.push(ilike(vuelo.codigoVuelo, `%${filters.codigo.trim()}%`))
  if (filters.fecha && /^\d{4}-\d{2}-\d{2}$/.test(filters.fecha)) condiciones.push(eq(vuelo.fechaSalida, filters.fecha))
  if (filters.origen?.trim()) condiciones.push(ilike(ciudad.nombre, `%${filters.origen.trim()}%`))
  if (filters.destino?.trim()) condiciones.push(ilike(destino.nombre, `%${filters.destino.trim()}%`))
  return db.select({ vuelo, origen: ciudad.nombre, destino: destino.nombre, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destino.zonaHoraria })
    .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).innerJoin(destino, eq(destino.idCiudad, vuelo.idCiudadDestino))
    .where(and(...condiciones)).orderBy(desc(vuelo.archivadoEn), desc(vuelo.fechaSalida), desc(vuelo.horaSalida)).limit(500)
}

export async function disponibilidadParaPromocion(idVuelo: number) {
  await validarAdministrador()
  const actual = await obtenerVueloProgramadoFuturo(idVuelo)
  const clases = [{ valor: 'PRIMERA_CLASE', nombre: 'Primera clase', capacidad: actual.capacidadPrimera }, { valor: 'CLASE_ECONOMICA', nombre: 'Clase económica', capacidad: actual.capacidadEconomica }]
  const rows = await db.select({ title: noticia.titulo, promoId: noticia.idPromocion, cupos: promocion.cuposDisponibles })
    .from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
    .where(and(eq(promocion.idVuelo, idVuelo), eq(promocion.activa, true), gt(promocion.fechaExpiracion, new Date())))
  return clases.map((clase) => ({ valor: clase.valor, nombre: clase.nombre, disponibles: Math.max(0, clase.capacidad - rows.filter((r) => r.title.startsWith(`Promoción [CLASE=${clase.valor}]`)).reduce((sum, r) => sum + r.cupos, 0)) }))
}
