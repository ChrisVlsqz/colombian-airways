import { sql } from 'drizzle-orm'
import {
  boolean,
  AnyPgColumn,
  check,
  date,
  integer,
  index,
  numeric,
  pgTable,
  serial,
  text,
  time,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  username: text('username'),
  displayUsername: text('displayUsername'),
  role: text('role').notNull().default('cliente'),
  mustChangePassword: boolean('mustChangePassword').notNull().default(false),
  active: boolean('active').notNull().default(true),
}, (table) => [uniqueIndex('user_email_lower_unique').on(sql`lower(${table.email})`), uniqueIndex('user_username_lower_unique').on(sql`lower(${table.username})`)])

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
}, (table) => [index('session_user_id_idx').on(table.userId)])

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
}, (table) => [index('account_user_id_idx').on(table.userId)])

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
}, (table) => [index('verification_identifier_idx').on(table.identifier)])

export const perfil = pgTable('perfil', {
  userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  tipoDocumento: text('tipo_documento'),
  numeroDocumento: text('numero_documento'),
  paisOrigen: text('pais_origen'),
  departamento: text('departamento'),
  municipio: text('municipio'),
  nombres: text('nombres'),
  apellidos: text('apellidos'),
  fechaNacimiento: date('fecha_nacimiento'),
  tipoVia: text('tipo_via'),
  numeroVia: text('numero_via'),
  complementoVia: text('complemento_via'),
  direccionAdicional: text('direccion_adicional'),
  genero: text('genero'),
  aceptaTratamientoDatos: boolean('acepta_tratamiento_datos')
    .notNull()
    .default(false),
  registroCompleto: boolean('registro_completo').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [uniqueIndex('perfil_documento_unico').on(table.tipoDocumento, sql`upper(${table.numeroDocumento})`)])

export const cuentaFinanciera = pgTable('cuenta_financiera', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
  saldo: numeric('saldo').notNull().default('0'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const tarjeta = pgTable('tarjeta', {
  idTarjeta: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  tipo: text('tipo').notNull(),
  titular: text('titular').notNull(),
  ultimosCuatro: text('ultimos_cuatro').notNull(),
  franquicia: text('franquicia').notNull().default('OTRA'),
  tokenCifrado: text('token_cifrado').notNull().unique(),
  mesVencimiento: integer('mes_vencimiento').notNull(),
  anioVencimiento: integer('anio_vencimiento').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  index('tarjeta_user_id_idx').on(table.userId),
  check('tarjeta_franquicia_check', sql`${table.franquicia} in ('VISA', 'MASTERCARD', 'AMEX', 'DISCOVER', 'DINERS', 'JCB', 'UNIONPAY', 'OTRA')`),
  check('tarjeta_anio_vencimiento_check', sql`${table.anioVencimiento} between 0 and 99`),
])

export const movimientoFinanciero = pgTable('movimiento_financiero', {
  idMovimiento: serial('id').primaryKey(),
  cuentaId: integer('cuenta_financiera_id').notNull().references(() => cuentaFinanciera.id, { onDelete: 'restrict' }),
  tipo: text('tipo').notNull(),
  valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
  referencia: text('referencia').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [index('movimiento_cuenta_fecha_idx').on(table.cuentaId, table.createdAt)])

export const pago = pgTable('pago', {
  idPago: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'restrict' }),
  tarjetaId: integer('tarjeta_id').references(() => tarjeta.idTarjeta, { onDelete: 'set null' }),
  metodo: text('metodo').notNull(),
  valor: numeric('valor', { precision: 12, scale: 2 }).notNull(),
  referencia: text('referencia').notNull().unique(),
  estado: text('estado').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [index('pago_user_created_idx').on(table.userId, table.createdAt)])

export const intentoLogin = pgTable('intento_login', {
  identificador: text('identificador').primaryKey(),
  intentos: integer('intentos').notNull().default(0),
  bloqueadoHasta: timestamp('bloqueado_hasta'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const registroActividad = pgTable('registro_actividad', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  accion: text('accion').notNull(),
  detalle: text('detalle'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [index('registro_actividad_user_id_idx').on(table.userId)])

export const auditoriaAdmin = pgTable('auditoria_admin', {
  id: serial('id').primaryKey(),
  administradorId: text('administrador_id'),
  administradorNombre: text('administrador_nombre').notNull(),
  administradorCorreo: text('administrador_correo').notNull(),
  accion: text('accion').notNull(),
  modulo: text('modulo').notNull(),
  entidad: text('entidad').notNull(),
  registroId: text('registro_id'),
  valoresAnteriores: text('valores_anteriores'),
  valoresNuevos: text('valores_nuevos'),
  ip: text('ip'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [index('auditoria_admin_fecha_idx').on(table.createdAt), index('auditoria_admin_actor_idx').on(table.administradorId), index('auditoria_admin_modulo_accion_idx').on(table.modulo, table.accion)])

export const parametroSistema = pgTable('parametro_sistema', {
  clave: text('clave').primaryKey(),
  valor: text('valor').notNull(),
  descripcion: text('descripcion'),
})

export const suscripcionNoticias = pgTable('suscripcion_noticias', {
  userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  activa: boolean('activa').notNull().default(true),
  suscritoEn: timestamp('suscrito_en').notNull().defaultNow(),
  canceladoEn: timestamp('cancelado_en'),
})

export const mensaje = pgTable('mensaje', {
  id: serial('id').primaryKey(),
  clienteId: text('cliente_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  remitenteId: text('remitente_id').notNull().references(() => user.id, { onDelete: 'restrict' }),
  destinatarioId: text('destinatario_id').references(() => user.id, { onDelete: 'set null' }),
  texto: text('texto').notNull(),
  leido: boolean('leido').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('mensaje_cliente_created_idx').on(table.clienteId, table.createdAt),
  index('mensaje_remitente_id_idx').on(table.remitenteId),
  index('mensaje_destinatario_id_idx').on(table.destinatarioId),
])

// Columnas verificadas contra information_schema de Supabase.
export const ciudad = pgTable('ciudad', {
  idCiudad: serial('id').primaryKey(),
  nombre: text('nombre').notNull().unique(),
  pais: text('pais').notNull().default('Colombia'),
  zonaHoraria: text('zona_horaria_iana').notNull().default('America/Bogota'),
  esCapitalNacional: boolean('es_capital_nacional').notNull().default(false),
  esOrigenInternacional: boolean('es_origen_internacional').notNull().default(false),
  esDestinoInternacional: boolean('es_destino_internacional').notNull().default(false),
  categoriaConectividad: text('categoria_conectividad').notNull().default('SECUNDARIA'),
  imagenUrl: text('imagen_url'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const sesionVisitante = pgTable('sesion_visitante', {
  idSesion: text('id').primaryKey(),
  token: text('token').notNull().unique(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const vuelo = pgTable('vuelo', {
  idVuelo: serial('id').primaryKey(),
  rutaId: integer('ruta_id').references(() => rutaAerea.idRuta),
  codigoVuelo: text('codigo_vuelo').notNull().unique(),
  idCiudadOrigen: integer('origen_id').notNull().references(() => ciudad.idCiudad),
  idCiudadDestino: integer('destino_id').notNull().references(() => ciudad.idCiudad),
  fechaSalida: date('fecha_salida', { mode: 'string' }).notNull(),
  horaSalida: time('hora_salida').notNull(),
  fechaLlegada: date('fecha_llegada', { mode: 'string' }).notNull(),
  horaLlegada: time('hora_llegada').notNull(),
  duracionMinutos: integer('tiempo_vuelo_minutos').notNull(),
  costoPorPersona: numeric('costo_persona').notNull(),
  costoEconomica: numeric('costo_economica').notNull(),
  costoPrimera: numeric('costo_primera').notNull(),
  tipo: text('tipo_vuelo').notNull(),
  capacidadPrimera: integer('capacidad_primera').notNull().default(25),
  capacidadEconomica: integer('capacidad_economica').notNull().default(125),
  estado: text('estado').notNull().default('PROGRAMADO'),
  imagen: text('imagen_url'),
  archivadoEn: timestamp('fecha_archivo'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const aeropuerto = pgTable('aeropuerto', {
  idAeropuerto: serial('id').primaryKey(),
  ciudadId: integer('ciudad_id').notNull().references(() => ciudad.idCiudad, { onDelete: 'cascade' }),
  codigo: text('codigo').notNull().unique(),
  nombre: text('nombre').notNull(),
  zonaHoraria: text('zona_horaria_iana').notNull(),
  principal: boolean('principal').notNull().default(true),
  activo: boolean('activo').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const rutaAerea = pgTable('ruta_aerea', {
  idRuta: serial('id').primaryKey(),
  origenId: integer('origen_id').notNull().references(() => ciudad.idCiudad),
  destinoId: integer('destino_id').notNull().references(() => ciudad.idCiudad),
  tipo: text('tipo').notNull(),
  frecuenciaDiariaMinima: integer('frecuencia_diaria_minima').notNull(),
  activa: boolean('activa').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('ruta_aerea_direccion_unique').on(table.origenId, table.destinoId),
  index('ruta_aerea_destino_activa_idx').on(table.destinoId, table.activa),
])

export const itinerario = pgTable('itinerario', {
  idItinerario: serial('id').primaryKey(),
  reservaCompraId: integer('reserva_compra_id').notNull().references(() => reservaCompra.idReservaCompra, { onDelete: 'cascade' }),
  tramo: text('tramo').notNull(),
  origenId: integer('origen_id').notNull().references(() => ciudad.idCiudad),
  destinoId: integer('destino_id').notNull().references(() => ciudad.idCiudad),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [uniqueIndex('itinerario_reserva_tramo_unique').on(table.reservaCompraId, table.tramo)])

export const itinerarioSegmento = pgTable('itinerario_segmento', {
  idSegmento: serial('id').primaryKey(),
  itinerarioId: integer('itinerario_id').notNull().references(() => itinerario.idItinerario, { onDelete: 'cascade' }),
  vueloId: integer('vuelo_id').notNull().references(() => vuelo.idVuelo),
  secuencia: integer('secuencia').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('itinerario_segmento_secuencia_unique').on(table.itinerarioId, table.secuencia),
  index('itinerario_segmento_vuelo_idx').on(table.vueloId),
])

export const promocion = pgTable('promocion', {
  idPromocion: serial('id').primaryKey(),
  idVuelo: integer('vuelo_id').notNull().references(() => vuelo.idVuelo, { onDelete: 'cascade' }),
  valorPromocional: numeric('valor_promocional').notNull(),
  cuposCubiertos: integer('cupos_cubiertos').notNull(),
  cuposDisponibles: integer('cupos_disponibles').notNull(),
  fechaExpiracion: timestamp('fecha_expiracion').notNull(),
  activa: boolean('activa').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('promocion_una_activa_por_vuelo_idx').on(table.idVuelo).where(sql`${table.activa} = true`),
])

export const noticia = pgTable('noticia', {
  idNoticia: serial('id').primaryKey(),
  titulo: text('titulo').notNull(),
  contenido: text('contenido').notNull(),
  tipo: text('tipo').notNull(),
  idVuelo: integer('vuelo_id').references(() => vuelo.idVuelo, { onDelete: 'set null' }),
  idPromocion: integer('promocion_id').references(() => promocion.idPromocion, { onDelete: 'set null' }),
  activa: boolean('activa').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const busquedaRegistrada = pgTable('busqueda_registrada', {
  idBusqueda: serial('id').primaryKey(),
  idSesion: text('sesion_visitante_id').references(() => sesionVisitante.idSesion, { onDelete: 'set null' }),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  idCiudadOrigen: integer('origen_id').references(() => ciudad.idCiudad, { onDelete: 'set null' }),
  idCiudadDestino: integer('destino_id').references(() => ciudad.idCiudad, { onDelete: 'set null' }),
  fechaSalida: date('fecha_salida', { mode: 'string' }),
  costoMinimo: numeric('costo_minimo'),
  costoMaximo: numeric('costo_maximo'),
  tipoVuelo: text('tipo_vuelo'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [index('busqueda_registrada_user_created_idx').on(table.userId, table.createdAt)])

export const pasajero = pgTable('pasajero', {
  idPasajero: serial('id').primaryKey(),
  documento: text('documento').notNull().unique(),
  nombres: text('nombres').notNull(),
  apellidos: text('apellidos').notNull(),
  fechaNacimiento: date('fecha_nacimiento', { mode: 'string' }).notNull(),
  genero: text('genero').notNull(),
  telefono: text('telefono').notNull(),
  correo: text('correo').notNull(),
  nombreContacto: text('nombre_contacto').notNull(),
  telefonoContacto: text('telefono_contacto').notNull(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const reservaCompra = pgTable('reserva_compra', {
  idReservaCompra: serial('id').primaryKey(),
  codigoReserva: text('codigo_reserva').notNull().unique(),
  clienteId: text('cliente_id').notNull().references(() => user.id),
  tipo: text('tipo').notNull(),
  tipoTrayecto: text('tipo_trayecto').notNull(),
  estado: text('estado').notNull().default('VIGENTE'),
  venceEn: timestamp('vence_en'),
  convertidaEn: timestamp('convertida_en'),
  valorTotal: numeric('valor_total').notNull(),
  pagoId: integer('pago_id').references(() => pago.idPago, { onDelete: 'set null' }),
  reemplazaReservaId: integer('reemplaza_reserva_id').references((): AnyPgColumn => reservaCompra.idReservaCompra, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('reserva_compra_pago_id_idx').on(table.pagoId),
  index('reserva_compra_cliente_tipo_idx').on(table.clienteId, table.tipo),
])

export const tiquete = pgTable('tiquete', {
  idTiquete: serial('id').primaryKey(),
  reservaCompraId: integer('reserva_compra_id').notNull().references(() => reservaCompra.idReservaCompra),
  pasajeroId: integer('pasajero_id').notNull().references(() => pasajero.idPasajero),
  vueloId: integer('vuelo_id').notNull().references(() => vuelo.idVuelo),
  tramo: text('tramo').notNull().default('IDA'),
  clase: text('clase').notNull(),
  numeroSilla: integer('numero_silla').notNull(),
  sillaConfirmada: boolean('silla_confirmada').notNull().default(false),
  cambiosSilla: integer('cambios_silla').notNull().default(0),
  estado: text('estado').notNull().default('ACTIVO'),
  checkinEn: timestamp('checkin_en'),
  pdfPasabordo: text('pdf_pasabordo'),
  valorPagado: numeric('valor_pagado').notNull(),
  promocionId: integer('promocion_id').references(() => promocion.idPromocion, { onDelete: 'set null' }),
  tiqueteOrigenId: integer('tiquete_origen_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('tiquete_vuelo_pasajero_activo_idx').on(table.vueloId, table.pasajeroId).where(sql`${table.estado} = 'ACTIVO'`),
  uniqueIndex('tiquete_vuelo_silla_activo_idx').on(table.vueloId, table.numeroSilla).where(sql`${table.estado} = 'ACTIVO'`),
  index('tiquete_reserva_created_idx').on(table.reservaCompraId, table.createdAt),
])

export const notificacionCorreo = pgTable('notificacion_correo', {
  idNotificacion: serial('id').primaryKey(),
  destinatario: text('destinatario').notNull(),
  asunto: text('asunto').notNull(),
  cuerpo: text('cuerpo').notNull(),
  estado: text('estado').notNull(),
  intentos: integer('intentos').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  check('notificacion_correo_estado_check', sql`${table.estado} in ('PENDIENTE', 'ENVIANDO', 'ENVIADO', 'FALLIDO', 'RESULTADO_INCIERTO')`),
])
