/**
 * Public, build-time configuration. Only VITE_* values reach the browser,
 * so never put a secret (service-role key, Gemini key) in a VITE_ variable.
 */
export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:8000',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined,
}

export const supabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey)
