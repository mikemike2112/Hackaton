import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

// null se le variabili mancano: login e pagine protette mostrano cosa configurare
export const supabase = url && anon ? createClient(url, anon) : null
if (!supabase) console.warn('[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY mancanti')
