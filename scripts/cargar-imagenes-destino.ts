import { loadEnvConfig } from '@next/env'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

let cerrarPool: (() => Promise<void>) | undefined

loadEnvConfig(process.cwd())

function slug(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '') }

async function main() {
  const [{ createClient }, { eq }, { db, pool }, { ciudad }] = await Promise.all([
    import('@supabase/supabase-js'), import('drizzle-orm'), import('../lib/db'), import('../lib/db/schema'),
  ])
  cerrarPool = () => pool.end()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) throw new Error('Configura NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY en .env.local antes de cargar los assets.')
  const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } })
  const assets = path.join(process.cwd(), 'public', 'assets')
  const files = new Map(readdirSync(assets).filter((name) => /\.(jpe?g|png|webp)$/i.test(name)).map((name) => [slug(path.parse(name).name), name]))
  files.set('buenosaires', files.get('buenosnaires') ?? 'buenosnaires.jpg')
  files.set('newyork', files.get('nuevayork') ?? 'nuevayork.jpg')
  const cities = await db.select().from(ciudad).orderBy(ciudad.idCiudad)
  const missing = cities.filter((city) => {
    const filename = files.get(slug(city.nombre))
    return !filename || !existsSync(path.join(assets, filename))
  }).map((city) => city.nombre)
  if (missing.length) throw new Error(`Faltan imágenes locales para estas ciudades: ${missing.join(', ')}`)
  let uploaded = 0
  for (const city of cities) {
    const filename = files.get(slug(city.nombre))
    if (!filename) continue
    const extension = path.extname(filename).toLowerCase()
    const objectPath = `${city.idCiudad}${extension}`
    const contentType = extension === '.png' ? 'image/png' : extension === '.webp' ? 'image/webp' : 'image/jpeg'
    const { error } = await supabase.storage.from('destinos').upload(objectPath, readFileSync(path.join(assets, filename)), { contentType, upsert: true, cacheControl: '3600' })
    if (error) throw new Error(`Error subiendo ${city.nombre}: ${error.message}`)
    const { data } = supabase.storage.from('destinos').getPublicUrl(objectPath)
    await db.update(ciudad).set({ imagenUrl: data.publicUrl }).where(eq(ciudad.idCiudad, city.idCiudad))
    uploaded++
    console.log(`Imagen cargada: ${city.nombre}`)
  }
  console.log(`${uploaded} imágenes de destino cargadas a Supabase Storage y asociadas a ciudad.imagen_url.`)
}

main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(async () => { await cerrarPool?.() })
