import { createClient } from '@supabase/supabase-js'
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env
export const db = url && key ? createClient(url, key) : null
