import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export function createAdminStorageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) throw new Error('Configura NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY en el servidor para administrar imágenes de destinos.')
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } })
}
