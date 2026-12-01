import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
if (!supabaseUrl || !secretKey) throw new Error('Missing server Supabase configuration.')

const storage = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
})
const logos = [
  ['visa', 'visa.png'],
  ['mastercard', 'mastercard.png'],
  ['americanexpress', 'americanexpress.png'],
  ['dinersclub', 'dinersclub.png'],
  ['discover', 'discover.png'],
  ['unionpay', 'unionpay.png'],
  ['jcb', 'jcb.png'],
]

for (const [brand, filename] of logos) {
  const bytes = await readFile(new URL(`../public/images/${filename}`, import.meta.url))
  const path = `franquicias/${filename}`
  const { error } = await storage.storage.from('destinos').upload(path, bytes, {
    contentType: 'image/png',
    cacheControl: '3600',
    upsert: true,
  })
  if (error) throw new Error(`Failed uploading ${brand}: ${error.message}`)
  const { data } = storage.storage.from('destinos').getPublicUrl(path)
  const response = await fetch(data.publicUrl)
  if (!response.ok) throw new Error(`Uploaded ${brand}, but its public URL returned HTTP ${response.status}.`)
  await response.body?.cancel()
  console.log(`${brand}: ${data.publicUrl}`)
}
