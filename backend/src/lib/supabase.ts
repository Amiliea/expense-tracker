import { createClient } from '@supabase/supabase-js'
import { config } from '../config'

export function createUserClient(token: string) {
  return createClient(config.supabaseUrl, config.supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}