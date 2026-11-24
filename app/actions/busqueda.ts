'use server'

import { and, asc, eq, gt, gte, ilike, inArray, lte, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { db } from '@/lib/db'
import { busquedaRegistrada, ciudad, noticia, promocion, vuelo } from '@/lib/db/schema'
import { convertirHoraLocalAInstante, fechaHoyEnBogota } from '@/lib/vuelos'
import { obtenerUsuarioActual } from '@/lib/session'
import { guardarIntencionReserva, obtenerOCrearSesionVisitante, vincularSesionVisitante, type IntencionReserva } from '@/lib/visitor-session'
import { obtenerOcupacionVuelos } from '@/lib/reservas/disponibilidad'

const esquemaBusqueda = z.object({
  codigo: z.string().trim().max(30).optional(),
  origenId: z.coerce.number().int().positive().optional(),
  destinoId: z.coerce.number().int().positive().optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa una fecha de salida válida.').optional(),
  horaDesde: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una hora inicial válida.').optional(),
  horaHasta: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una hora final válida.').optional(),
  costoMaximo: z.coerce.number().finite().positive().optional(),
  tipo: z.enum(['NACIONAL', 'INTERNACIONAL']).optional(),
}).superRefine((data, context) => {
  if (data.origenId && data.destinoId && data.origenId === data.destinoId) context.addIssue({ code: 'custom', path: ['destinoId'], message: 'El origen y el destino deben ser distintos.' })
  if (data.horaDesde && data.horaHasta && data.horaDesde > data.horaHasta) context.addIssue({ code: 'custom', path: ['horaHasta'], message: 'La hora final debe ser posterior a la inicial.' })
  if (data.fecha) {
    const [y, m, d] = data.fecha.split('-').map(Number)
    const valid = new Date(Date.UTC(y, m - 1, d))
    if (valid.getUTCFullYear() !== y || valid.getUTCMonth() + 1 !== m || valid.getUTCDate() !== d) context.addIssue({ code: 'custom', path: ['fecha'], message: 'La fecha de salida no es válida.' })
    else if (data.fecha < fechaHoyEnBogota()) context.addIssue({ code: 'custom', path: ['fecha'], message: 'La fecha de salida no puede ser anterior a hoy.' })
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
  capacidadPrimera: number; capacidadEconomica: number; disponiblesPrimera: number; disponiblesEconomica: number; imagen: string | null; zonaOrigen: string; zonaDestino: string
  promociones: { id: number; clase: 'PRIMERA_CLASE' | 'CLASE_ECONOMICA'; tarifa: string; cupos: number; expiracion: string }[]
}

export type ResultadoBusqueda = { success: boolean; message?: string; vuelos?: VueloEncontrado[] }

type FiltrosBusqueda = z.infer<typeof esquemaBusqueda>

async function ejecutarBusqueda(d: FiltrosBusqueda, registrar: boolean): Promise<ResultadoBusqueda> {
  try {
    const usuario = await obtenerUsuarioActual()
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
      .where(and(...condiciones)).orderBy(asc(vuelo.fechaSalida), asc(vuelo.horaSalida))
    const futuros = rows.filter((row) => {
      try { return convertirHoraLocalAInstante(`${row.vuelo.fechaSalida}T${row.vuelo.horaSalida.slice(0, 5)}`, row.zonaOrigen) > new Date() }
      catch { return false }
    })
    const ocupacion = await obtenerOcupacionVuelos(futuros.map(({ vuelo: flight }) => flight.idVuelo))
    const disponibles = futuros.map((row) => {
      const ocupados = ocupacion.get(row.vuelo.idVuelo) ?? { PRIMERA: 0, ECONOMICA: 0 }
      return {
        ...row,
        disponiblesPrimera: Math.max(0, row.vuelo.capacidadPrimera - ocupados.PRIMERA),
        disponiblesEconomica: Math.max(0, row.vuelo.capacidadEconomica - ocupados.ECONOMICA),
      }
    }).filter((row) => row.disponiblesPrimera > 0 || row.disponiblesEconomica > 0)

    if (registrar && (usuario?.rol === 'cliente' || !usuario)) {
      const sesionVisitante = await obtenerOCrearSesionVisitante()
      if (usuario) await vincularSesionVisitante(usuario.id)
      await db.insert(busquedaRegistrada).values({
        idSesion: sesionVisitante.id,
        userId: usuario?.rol === 'cliente' ? usuario.id : null,
        idCiudadOrigen: d.origenId ?? null, idCiudadDestino: d.destinoId ?? null, fechaSalida: d.fecha ?? null,
        costoMaximo: d.costoMaximo?.toFixed(2) ?? null, tipoVuelo: d.tipo ?? null,
      })
    }
    const promociones = disponibles.length ? await db.select({ promo: promocion, titulo: noticia.titulo })
      .from(promocion).innerJoin(noticia, eq(noticia.idPromocion, promocion.idPromocion))
      .where(and(inArray(promocion.idVuelo, disponibles.map((r) => r.vuelo.idVuelo)), eq(promocion.activa, true), eq(noticia.activa, true), gt(promocion.fechaExpiracion, new Date()), gt(promocion.cuposDisponibles, 0))) : []
    const resultado = disponibles.map(({ vuelo: f, origen, destino, zonaOrigen, zonaDestino, disponiblesPrimera, disponiblesEconomica }) => ({
      id: f.idVuelo, codigo: f.codigoVuelo, tipo: f.tipo, origenId: f.idCiudadOrigen, destinoId: f.idCiudadDestino, origen, destino,
      fechaSalida: f.fechaSalida, horaSalida: f.horaSalida, fechaLlegada: f.fechaLlegada, horaLlegada: f.horaLlegada,
      duracion: f.duracionMinutos, costo: f.costoPorPersona, costoEconomica: f.costoEconomica, costoPrimera: f.costoPrimera, capacidadPrimera: f.capacidadPrimera,
      capacidadEconomica: f.capacidadEconomica, disponiblesPrimera, disponiblesEconomica, imagen: f.imagen, zonaOrigen, zonaDestino,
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

export async function buscarVuelosMulticriterio(formData: FormData): Promise<ResultadoBusqueda> {
  const parsed = normalizarBusqueda(formData)
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? 'Revisa los filtros de búsqueda.' }
  return ejecutarBusqueda(parsed.data, true)
}

/** HU-36: muestra el inventario inicial sin registrar una búsqueda vacía. */
export async function vuelosInicialesDisponibles(): Promise<ResultadoBusqueda> {
  return ejecutarBusqueda({}, false)
}

export async function crearIntencionReserva(intencion: IntencionReserva) {
  const usuario = await obtenerUsuarioActual()
  if (usuario && usuario.rol !== 'cliente') return { success: false, message: 'La reserva está disponible para clientes.' }
  if (!Number.isSafeInteger(intencion.vueloId) || intencion.vueloId <= 0 || !['PRIMERA_CLASE', 'CLASE_ECONOMICA'].includes(intencion.clase) || !['RESERVAR', 'COMPRAR'].includes(intencion.accion ?? 'RESERVAR') || (intencion.promocionId !== null && (!Number.isSafeInteger(intencion.promocionId) || intencion.promocionId <= 0))) {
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
    const accion = intencion.accion ?? 'RESERVAR'
    await guardarIntencionReserva({ ...intencion, accion }, sesionVisitante.id)
    return { success: true, redirectTo: usuario ? `/${accion === 'COMPRAR' ? 'comprar' : 'reservar'}/${intencion.vueloId}` : '/iniciar-sesion?continuar=1' }
  } catch (error) {
    console.error('Error guardando intención de reserva', error)
    return { success: false, message: 'No pudimos conservar esa selección. Inténtalo de nuevo.' }
  }
}
