import { supabase } from '../lib/supabase.js';

// Da usare DOPO requireAuth: carica l'azienda dell'utente e pretende status 'active'.
export async function requireActiveCompany(req, res, next) {
  try {
    const { data, error } = await supabase().from('companies').select('*').eq('id', req.user.id).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Azienda non registrata' });
    if (data.status !== 'active') return res.status(403).json({ error: `Azienda non attiva (${data.status})` });
    req.company = data;
    next();
  } catch (e) {
    console.error('[company] requireActiveCompany', e);
    res.status(500).json({ error: 'Errore database' });
  }
}
