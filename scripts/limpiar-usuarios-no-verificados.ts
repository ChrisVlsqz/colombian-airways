import dotenv from 'dotenv'
import { Client } from 'pg'
import { resolve } from 'node:path'

dotenv.config({ path: resolve(process.cwd(), '.env.local') })
dotenv.config()

const ejecutar = process.argv.includes('--ejecutar')
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) throw new Error('Falta DATABASE_URL en .env.local o el entorno.')

const client = new Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } })

async function main() {
try {
  await client.connect()
  await client.query('BEGIN')

  // Relee y bloquea el conjunto candidato durante el reporte o la eliminación.
  const candidatos = await client.query(`
    SELECT id, email, role, "emailVerified", active, "createdAt"
    FROM public."user"
    WHERE "emailVerified" = false AND role <> 'root'
    ORDER BY "createdAt", id
    FOR UPDATE
  `)
  const resumen = await client.query(`
    WITH candidatos AS (
      SELECT id FROM public."user" WHERE "emailVerified" = false AND role <> 'root'
    ), pasajeros AS (
      SELECT id FROM public.pasajero WHERE user_id IN (SELECT id FROM candidatos)
    ), reservas AS (
      SELECT id FROM public.reserva_compra WHERE cliente_id IN (SELECT id FROM candidatos)
    ), cuentas AS (
      SELECT id FROM public.cuenta_financiera WHERE user_id IN (SELECT id FROM candidatos)
    )
    SELECT
      (SELECT count(*)::int FROM candidatos) AS usuarios,
      (SELECT count(*)::int FROM public.perfil WHERE user_id IN (SELECT id FROM candidatos)) AS perfiles,
      (SELECT count(*)::int FROM public."session" WHERE "userId" IN (SELECT id FROM candidatos)) AS sesiones,
      (SELECT count(*)::int FROM public.account WHERE "userId" IN (SELECT id FROM candidatos)) AS cuentas_auth,
      (SELECT count(*)::int FROM public.suscripcion_noticias WHERE user_id IN (SELECT id FROM candidatos)) AS suscripciones,
      (SELECT count(*)::int FROM public.mensaje WHERE cliente_id IN (SELECT id FROM candidatos) OR remitente_id IN (SELECT id FROM candidatos) OR destinatario_id IN (SELECT id FROM candidatos)) AS mensajes,
      (SELECT count(*)::int FROM public.registro_actividad WHERE user_id IN (SELECT id FROM candidatos)) AS actividades,
      (SELECT count(*)::int FROM public.busqueda_registrada WHERE user_id IN (SELECT id FROM candidatos)) AS busquedas,
      (SELECT count(*)::int FROM public.pasajero WHERE user_id IN (SELECT id FROM candidatos)) AS pasajeros,
      (SELECT count(*)::int FROM public.reserva_compra WHERE cliente_id IN (SELECT id FROM candidatos)) AS reservas,
      (SELECT count(*)::int FROM public.tiquete WHERE reserva_compra_id IN (SELECT id FROM reservas) OR pasajero_id IN (SELECT id FROM pasajeros)) AS tiquetes,
      (SELECT count(*)::int FROM public.pago WHERE user_id IN (SELECT id FROM candidatos)) AS pagos,
      (SELECT count(*)::int FROM public.movimiento_financiero WHERE cuenta_financiera_id IN (SELECT id FROM cuentas)) AS movimientos,
      (SELECT count(*)::int FROM public.tarjeta WHERE user_id IN (SELECT id FROM candidatos)) AS tarjetas
  `)

  const financiero = await client.query(`
    WITH candidatos AS (
      SELECT id, email FROM public."user" WHERE "emailVerified" = false AND role <> 'root'
    )
    SELECT u.email, cf.id AS cuenta_id, cf.saldo,
      (SELECT count(*)::int FROM public.movimiento_financiero mf WHERE mf.cuenta_financiera_id = cf.id) AS movimientos,
      (SELECT count(*)::int FROM public.tarjeta t WHERE t.user_id = u.id) AS tarjetas,
      (SELECT count(*)::int FROM public.pago p WHERE p.user_id = u.id) AS pagos
    FROM candidatos u
    LEFT JOIN public.cuenta_financiera cf ON cf.user_id = u.id
    ORDER BY u.email
  `)
  const referencias = await client.query(`
    SELECT c.conrelid::regclass::text AS tabla, c.conname AS constraint_name,
      pg_get_constraintdef(c.oid) AS definicion
    FROM pg_constraint c
    WHERE c.contype = 'f'
      AND c.confrelid IN ('public.cuenta_financiera'::regclass, 'public.tarjeta'::regclass, 'public.pago'::regclass)
    ORDER BY tabla, constraint_name
  `)

  console.log(JSON.stringify({
    modo: ejecutar ? 'BORRADO' : 'SOLO REPORTE',
    criterio: 'emailVerified = false AND role <> root',
    usuarios: candidatos.rows,
    resumen: resumen.rows[0],
    detalleFinanciero: financiero.rows,
    referenciasFinancieras: referencias.rows,
  }, null, 2))

  if (ejecutar) {
    await client.query(`
      CREATE TEMP TABLE limpieza_candidatos ON COMMIT DROP AS
      SELECT id FROM public."user" WHERE "emailVerified" = false AND role <> 'root'
    `)
    await client.query(`
      CREATE TEMP TABLE limpieza_pasajeros ON COMMIT DROP AS
      SELECT id FROM public.pasajero WHERE user_id IN (SELECT id FROM limpieza_candidatos)
    `)
    await client.query(`
      CREATE TEMP TABLE limpieza_reservas ON COMMIT DROP AS
      SELECT id FROM public.reserva_compra WHERE cliente_id IN (SELECT id FROM limpieza_candidatos)
    `)

    // El trigger protege la inmutabilidad financiera del uso normal. Esta limpieza
    // administrativa explícita elimina también los datos financieros del conjunto
    // sin verificar, en la misma transacción que sus cuentas y usuarios.
    await client.query(`ALTER TABLE public.movimiento_financiero DISABLE TRIGGER movimiento_financiero_inmutable`)
    await client.query(`DELETE FROM public.movimiento_financiero WHERE cuenta_financiera_id IN (SELECT id FROM public.cuenta_financiera WHERE user_id IN (SELECT id FROM limpieza_candidatos))`)
    await client.query(`ALTER TABLE public.movimiento_financiero ENABLE TRIGGER movimiento_financiero_inmutable`)
    await client.query(`DELETE FROM public.tarjeta WHERE user_id IN (SELECT id FROM limpieza_candidatos)`)
    await client.query(`DELETE FROM public.cuenta_financiera WHERE user_id IN (SELECT id FROM limpieza_candidatos)`)
    await client.query(`DELETE FROM public.tiquete WHERE reserva_compra_id IN (SELECT id FROM limpieza_reservas) OR pasajero_id IN (SELECT id FROM limpieza_pasajeros)`)
    await client.query(`DELETE FROM public.reserva_compra WHERE id IN (SELECT id FROM limpieza_reservas)`)
    await client.query(`DELETE FROM public.pasajero WHERE id IN (SELECT id FROM limpieza_pasajeros)`)
    await client.query(`DELETE FROM public.pago WHERE user_id IN (SELECT id FROM limpieza_candidatos)`)
    await client.query(`DELETE FROM public.registro_actividad WHERE user_id IN (SELECT id FROM limpieza_candidatos)`)
    await client.query(`DELETE FROM public.busqueda_registrada WHERE user_id IN (SELECT id FROM limpieza_candidatos)`)
    await client.query(`DELETE FROM public.mensaje WHERE cliente_id IN (SELECT id FROM limpieza_candidatos) OR remitente_id IN (SELECT id FROM limpieza_candidatos) OR destinatario_id IN (SELECT id FROM limpieza_candidatos)`)
    await client.query(`DELETE FROM public.user WHERE id IN (SELECT id FROM limpieza_candidatos) AND "emailVerified" = false AND role <> 'root'`)
    await client.query('COMMIT')
    console.log('Borrado confirmado. La cuenta root fue excluida explícitamente.')
  } else {
    await client.query('ROLLBACK')
    console.log('No se borró nada. Ejecuta con --ejecutar tras revisar el alcance.')
  }
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined)
  throw error
} finally {
  await client.end()
}
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
