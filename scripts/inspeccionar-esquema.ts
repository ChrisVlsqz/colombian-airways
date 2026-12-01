import dotenv from 'dotenv'
import { Client } from 'pg'
import { resolve } from 'node:path'
import { writeFile } from 'node:fs/promises'

dotenv.config({ path: resolve(process.cwd(), '.env.local'), quiet: true })
dotenv.config({ quiet: true })

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('Falta DATABASE_URL en .env.local o el entorno.')

async function main() {
  const client = new Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } })
  try {
    await client.connect()
    const tables = await client.query(`
        SELECT table_name, table_type
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type IN ('BASE TABLE', 'VIEW')
        ORDER BY table_name
      `)
    const columns = await client.query(`
        SELECT c.table_name, c.column_name, c.data_type, c.is_nullable,
          EXISTS (
            SELECT 1
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON kcu.constraint_schema = tc.constraint_schema
              AND kcu.constraint_name = tc.constraint_name
              AND kcu.table_name = tc.table_name
            WHERE tc.table_schema = c.table_schema
              AND tc.table_name = c.table_name
              AND tc.constraint_type = 'PRIMARY KEY'
              AND kcu.column_name = c.column_name
          ) AS primary_key
        FROM information_schema.columns c
        WHERE c.table_schema = 'public'
        ORDER BY c.table_name, c.ordinal_position
      `)
    const foreignKeys = await client.query(`
        SELECT tc.table_name, kcu.column_name, ccu.table_name AS referenced_table,
          ccu.column_name AS referenced_column, rc.delete_rule
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name AND tc.constraint_schema = kcu.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = tc.constraint_name AND ccu.constraint_schema = tc.constraint_schema
        JOIN information_schema.referential_constraints rc
          ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.constraint_schema
        WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
        ORDER BY tc.table_name, kcu.column_name
      `)
    const byTable = new Map<string, typeof columns.rows>()
    for (const column of columns.rows) {
      const existing = byTable.get(column.table_name) ?? []
      existing.push(column)
      byTable.set(column.table_name, existing)
    }
    const output = {
      tablas: tables.rows.map(({ table_name, table_type }) => ({
        nombre: table_name,
        tipo: table_type === 'BASE TABLE' ? 'tabla' : 'vista',
        columnas: (byTable.get(table_name) ?? []).map(({ column_name, data_type, is_nullable, primary_key }) => ({
          nombre: column_name,
          tipo: data_type,
          requerido: is_nullable === 'NO',
          ...(primary_key ? { clavePrimaria: true } : {}),
        })),
      })),
      clavesForaneas: foreignKeys.rows,
    }
    const destination = resolve(process.cwd(), 'supabase', 'esquema-actual.json')
    await writeFile(destination, JSON.stringify(output, null, 2) + '\n', 'utf8')
    console.log(`Esquema guardado en ${destination}`)
    console.log(`Tablas y vistas: ${output.tablas.length}; claves foráneas: ${output.clavesForaneas.length}`)
    console.log(output.tablas.map((table) => `- ${table.nombre}: ${table.columnas.map((column) => column.nombre).join(', ')}`).join('\n'))
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
