import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const databaseUrl = process.env.DATABASE_URL?.trim()

if (!databaseUrl) {
  throw new Error('Falta DATABASE_URL. Configúrala en .env.local con la cadena PostgreSQL de Supabase y reinicia Next.js.')
}

let parsedDatabaseUrl: URL
try {
  parsedDatabaseUrl = new URL(databaseUrl)
} catch {
  throw new Error('DATABASE_URL no es una URL válida. Copia la cadena PostgreSQL desde Connect en Supabase.')
}

if (!['postgres:', 'postgresql:'].includes(parsedDatabaseUrl.protocol) || !parsedDatabaseUrl.username || !parsedDatabaseUrl.password) {
  throw new Error('DATABASE_URL debe ser una URL PostgreSQL con usuario y contraseña. Verifica la cadena de Supabase.')
}

export const pool = new Pool({ connectionString: databaseUrl })
export const db = drizzle(pool, { schema })
