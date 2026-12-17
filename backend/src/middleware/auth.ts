import type { NextFunction, Request, Response } from 'express';
import { supabase } from '../lib/supabase';

export interface AuthUser { id: string; role?: string }

declare global {
  namespace Express {
    interface Request { user?: AuthUser }
  }
}

// Verifica il JWT Supabase (Bearer) e valorizza req.user.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: 'Token mancante' });
  try {
    const { data, error } = await supabase().auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Token non valido' });
    req.user = { id: data.user.id, role: data.user.app_metadata?.role };
    next();
  } catch {
    res.status(401).json({ error: 'Token non valido' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Solo admin' });
  next();
}
