import { supabase } from '../lib/supabase.js';

// Verifica il JWT Supabase (Bearer) e valorizza req.user = { id, role }.
export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: 'Token mancante' });
  try {
    const { data, error } = await supabase().auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Token non valido' });
    req.user = { id: data.user.id, email: data.user.email, role: data.user.app_metadata?.role };
    next();
  } catch {
    res.status(401).json({ error: 'Token non valido' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Solo admin' });
  next();
}
