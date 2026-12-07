import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env, supabaseConfigured } from './env'

/** Browser Supabase client. Uses only the public publishable key; data is protected by RLS. */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(env.supabaseUrl!, env.supabaseKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null
