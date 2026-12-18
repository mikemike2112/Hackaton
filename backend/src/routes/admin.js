import { publicCompany } from '../config/plans.js';
import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const STATUSES = ['pending_review', 'active', 'rejected'];

const r = Router();

r.get('/admin/companies', requireAuth, requireAdmin, async (req, res) => {
  const status = req.query.status ?? 'pending_review';
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Status non valido' });
  const { data, error } = await supabase().from('companies').select('*').eq('status', status)
    .order('created_at').order('name'); // ordine di ingresso, nome a parità di data
  if (error) {
    console.error('[admin] list', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.json(data.map(publicCompany));
});

r.patch('/admin/companies/:id', requireAuth, requireAdmin, async (req, res) => {
  const { status, reject_reason } = req.body ?? {};
  // pending_review = disattivazione: l'azienda torna in revisione, riattivabile con «Approva»
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: "Status deve essere 'active', 'rejected' o 'pending_review'" });
  }
  const reason = status === 'rejected' && typeof reject_reason === 'string' && reject_reason.trim()
    ? reject_reason.trim() : null;
  const { data, error } = await supabase().from('companies')
    .update({ status, reject_reason: reason }).eq('id', req.params.id).select().maybeSingle();
  if (error) {
    // id non uuid → 22P02
    if (error.code === '22P02') return res.status(400).json({ error: 'Id non valido' });
    console.error('[admin] patch', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  if (!data) return res.status(404).json({ error: 'Azienda non trovata' });
  res.json(publicCompany(data));
});

export default r;
