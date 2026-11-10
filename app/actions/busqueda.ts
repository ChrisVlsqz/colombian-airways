'use server'

import { and, asc, eq, gt, gte, ilike, inArray, lte, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { db } from '@/lib/db'
import { busquedaRegistrada, ciudad, noticia, promocion, vuelo } from '@/lib/db/schema'
import { convertirHoraLocalAInstante } from '@/lib/vuelos'
import { obtenerUsuarioActual } from '@/lib/session'
import { guardarIntencionReserva, obtenerOCrearSesionVisitante, vincularSesionVisitante, type IntencionReserva } from '@/lib/visitor-session'

const esquemaBusqueda = z.object({
  codigo: z.string().trim().max(30).optional(),
  origenId: z.coerce.number().int().positive().optional(),
  destinoId: z.coerce.number().int().positive().optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  horaDesde: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  horaHasta: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  costoMaximo: z.coerce.number().finite().positive().optional(),
  tipo: z.enum(['NACIONAL', 'INTERNACIONAL']).optional(),
}).superRefine((data, context) => {
  if (data.origenId && data.destinoId && data.origenId === data.destinoId) context.addIssue({ code: 'custom', path: ['destinoId'], message: 'El origen y el destino deben ser distintos.' })
  if (data.horaDesde && data.horaHasta && data.horaDesde > data.horaHasta) context.addIssue({ code: 'custom', path: ['horaHasta'], message: 'La hora final debe ser posterior a la inicial.' })
  if (data.fecha) {
    const [y, m, d] = data.fecha.split('-').map(Number)
    const valid = new Date(Date.UTC(y, m - 1, d))
    if (valid.getUTCFullYear() !== y || valid.getUTCMonth() + 1 !== m || valid.getUTCDate() !== d) context.addIssue({ code: 'custom', path: ['fecha'], message: 'La fecha de salida no es válida.' })
  }
})

function normalizarBusqueda(formData: FormData) {
  const raw = Object.fromEntries(formData.entries())
  for (const [key, value] of Object.entries(raw)) if (value === '') delete raw[key]
  return esquemaBusqueda.safeParse(raw)
}

export type VueloEncontrado = {
  id: number; codigo: string; tipo: string; origenId: number; destinoId: number; origen: string; destino: string
  fechaSalida: string; horaSalida: string; fechaLlegada: string; horaLlegada: string; duracion: number; costo: string; costoEconomica: string; costoPrimera: string
  capacidadPrimera: number; capacidadEconomica: number; imagen: string | null; zonaOrigen: string; zonaDestino: string
  promociones: { id: number; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; tarifa: string; cupos: number; expiracion: string }[]
}

export type ResultadoBusqueda = { success: boolean; message?: string; vuelos?: VueloEncontrado[] }

export async function buscarVuelosMulticriterio(formData: FormData): Promise<ResultadoBusqueda> {
  const parsed = normalizarBusqueda(formData)
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los filtros de búsqueda.' }
  const d = parsed.data
  const usuario = await obtenerUsuarioActual()
  try {
    const sesionVisitante = await obtenerOCrearSesionVisitante()
    if (usuario) await vincularSesionVisitante(usuario.id)
    const condiciones = [eq(vuelo.estado, 'PROGRAMADO')]
    if (d.codigo) condiciones.push(ilike(vuelo.codigoVuelo, `%${d.codigo}%`))
    if (d.origenId) condiciones.push(eq(vuelo.idCiudadOrigen, d.origenId))
    if (d.destinoId) condiciones.push(eq(vuelo.idCiudadDestino, d.destinoId))
    if (d.fecha) condiciones.push(eq(vuelo.fechaSalida, d.fecha))
    if (d.horaDesde) condiciones.push(gte(vuelo.horaSalida, `${d.horaDesde}:00`))
    if (d.horaHasta) condiciones.push(lte(vuelo.horaSalida, `${d.horaHasta}:59`))
    if (d.costoMaximo) condiciones.push(or(lte(vuelo.costoEconomica, d.costoMaximo.toFixed(2)), lte(vuelo.costoPrimera, d.costoMaximo.toFixed(2)))!)
    if (d.tipo) condiciones.push(eq(vuelo.tipo, d.tipo))
    const destinoAlias = alias(ciudad, 'resultado_ciudad_destino')
    const rows = await db.select({ vuelo, origen: ciudad.nombre, destino: destinoAlias.nombre, zonaOrigen: ciudad.zonaHoraria, zonaDestino: destinoAlias.zonaHoraria })
      .from(vuelo).innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen))
      .innerJoin(destinoAlias, eq(destinoAlias.idCiudad, vuelo.idCiudadDestino))
      .where(and(...condiciones)).orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida)).limit(300)
    const futuros = rows.filter((row) => {
      try { return convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zonaOrigen) > new Date() }
      catch { return false }
    })
    if (usuario?.rol === 'cliente' || !usuario) {
      await db.insert(busquedaRegistrada).values({
        idSesion: sesionVisitante.id,
        userId: usuario?.rol === 'cliente' ? usuario.id : null,
        idCiudadOrigen: d.origenId ?? null, idCiudadDestino: d.destinoId ?? null, fechaSalida: d.fecha ?? null,
        costoMaximo: d.costoMaximo?.toFixed(2) ?? null, tipoVuelo: d.tipo ?? null,
      })
    }
    const promociones = futuros.length ? await db.select({ promo: promocion, titulo: noticia.titulo })
      .from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(inArray(promocion.idVuelo, futuros.map((r) => r.vuelo.idVuelo)), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))) : []
    const resultado = futuros.map(({ vuelo: f, origen, destino, zonaOrigen, zonaDestino }) => ({
      id: f.idVuelo, codigo: f.codigoVuelo, tipo: f.tipo, origenId: f.idCiudadOrigen, destinoId: f.idCiudadDestino, origen, destino,
      fechaSalida: f.fechaSalida, horaSalida: f.horaSalida, fechaLlegada: f.fechaLlegada, horaLlegada: f.horaLlegada,
      duracion: f.duracionMinutos, costo: f.costoPorPersona, costoEconomica: f.costoEconomica, costoPrimera: f.costoPrimera, capacidadPrimera: f.capacidadPrimera,
      capacidadEconomica: f.capacidadEconomica, imagen: f.imagen, zonaOrigen, zonaDestino,
      promociones: promociones.filter((p) => p.promo.idVuelo === f.idVuelo).flatMap((p) => {
        const match = /^Promoción \[CLASE=(PRIMERA_CLASE|CLASE_ECONOMICA)\]/.exec(p.titulo)
        return match ? [{ id: p.promo.idPromocion, clase: match[1] as 'PRIMERA_CLASE' | 'CLASE_ECONOMICA', tarifa: p.promo.valorPromocional, cupos: p.promo.cuposDisponibles, expiracion: p.promo.fechaExpiracion.toISOString() }] : []
      }),
    }))
    return { success: true, vuelos: resultado, message: resultado.length ? `${resultado.length} vuelo(s) encontrado(s).` : 'No encontramos vuelos con esos criterios. Prueba ampliar la búsqueda.' }
  } catch (error) {
    console.error('Error en búsqueda multicriterio', error)
    return { success: false, message: 'No fue posible realizar la búsqueda en este momento.' }
  }
}

export async function crearIntencionReserva(intencion: IntencionReserva) {
  const usuario = await obtenerUsuarioActual()
  if (usuario && usuario.rol !== 'cliente') return { success: false, message: 'La reserva está disponible para clientes.' }
  if (!Number.isSafeInteger(intencion.vueloId) || intencion.vueloId <= 0 || !['PRIMERA_CLASE', 'CLASE_ECONOMICA'].includes(intencion.clase) || (intencion.promocionId !== null && (!Number.isSafeInteger(intencion.promocionId) || intencion.promocionId <= 0))) {
    return { success: false, message: 'La selección de vuelo no es válida.' }
  }
  try {
    const [row] = await db.select({ vuelo, zona: ciudad.zonaHoraria }).from(vuelo)
      .innerJoin(ciudad, eq(ciudad.idCiudad, vuelo.idCiudadOrigen)).where(eq(vuelo.idVuelo, intencion.vueloId)).limit(1)
    if (!row || row.vuelo.estado !== 'PROGRAMADO' || convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zona) <= new Date()) {
      return { success: false, message: 'Ese vuelo ya no está disponible.' }
    }
    if (intencion.promocionId) {
      const [promo] = await db.select({ promo: promocion, titulo: noticia.titulo }).from(promocion)
        .innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
        .where(and(eq(promocion.idPromocion, intencion.promocionId), eq(promocion.idVuelo, intencion.vueloId), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))).limit(1)
      if (!promo || !promo.titulo.startsWith(`Promoción [CLASE=${intencion.clase}]`)) return { success: false, message: 'La promoción seleccionada ya no está vigente.' }
    }
    const sesionVisitante = await obtenerOCrearSesionVisitante()
    if (usuario) await vincularSesionVisitante(usuario.id)
    await guardarIntencionReserva(intencion, sesionVisitante.id)
    return { success: true, redirectTo: usuario ? '/reservar' : '/iniciar-sesion?continuar=1' }
  } catch (error) {
    console.error('Error guardando intención de reserva', error)
    return { success: false, message: 'No pudimos conservar esa selección. Inténtalo de nuevo.' }
  }
}
