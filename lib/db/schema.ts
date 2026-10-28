import { sql } from 'drizzle-orm'
import {
  boolean,
  date,
  integer,
  index,
  numeric,
  pgTable,
  serial,
  text,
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
