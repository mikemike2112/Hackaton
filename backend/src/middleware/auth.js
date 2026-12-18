import { supabase } from '../lib/supabase.js';

// Verifica il JWT Supabase (Bearer) e valorizza req.user = { id, role }.
export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: 'Token mancante' });
  try {
    const { data, error } = await supabase().auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Token non valido' });
    // amr dal payload: il token è già stato verificato da getUser
    let amr = [];
    try { amr = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).amr ?? []; } catch { /* nessun amr */ }
    req.user = { id: data.user.id, email: data.user.email, role: data.user.app_metadata?.role,
      confirmed: !!data.user.email_confirmed_at, amr };
    next();
  } catch {
    res.status(401).json({ error: 'Token non valido' });
  }
}

// Come requireAuth, ma un token assente/non valido/revocato non blocca: prosegue senza req.user.
export async function optionalAuth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (token) {
    try {
      const { data, error } = await supabase().auth.getUser(token);
      if (!error && data.user) req.user = { id: data.user.id, email: data.user.email, role: data.user.app_metadata?.role };
    } catch { /* ponytail: errore di rete verso Supabase = ospite → niente retry */ }
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Solo admin' });
  next();
}
