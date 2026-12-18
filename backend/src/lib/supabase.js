import { createClient } from '@supabase/supabase-js';

let client = null;

// Lazy: senza env non crasha all'import, solo alla prima chiamata.
export function supabase() {
  if (client) return client;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('[supabase] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY mancanti');
    throw new Error('Supabase non configurato');
  }
  client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  return client;
}
