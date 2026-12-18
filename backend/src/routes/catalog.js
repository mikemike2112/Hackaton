import { Router } from 'express';
import { PLANS } from '../config/plans.js';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

const r = Router();

// Acquisto = copia completa (con soluzioni) del test di catalogo nell'azienda.
// ponytail: nessun pagamento, e un secondo acquisto crea un'altra copia → controllo duplicati / pagamento
r.post('/catalog/:id/buy', requireAuth, requireActiveCompany, async (req, res) => {
  if (!PLANS[req.company.plan].catalog) {
    return res.status(403).json({ error: 'Il catalogo richiede il piano platform_pack' });
  }
  const { data: t, error } = await supabase().from('tests').select('*')
    .eq('id', req.params.id).is('company_id', null).maybeSingle();
  if (error && error.code !== '22P02') { // 22P02 = id non è un uuid
    console.error('[catalog] select', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  if (!t) return res.status(404).json({ error: 'Test del catalogo non trovato' });
  const { data, error: e2 } = await supabase().from('tests').insert({
    company_id: req.company.id,
    source_id: t.id, // pacchetto d'origine: identità del boost
    title: t.title,
    sector: t.sector,
    duration_sec: t.duration_sec,
    pass_score: t.pass_score,
    questions: t.questions,
    price: null,
  }).select().single();
  if (e2) {
    console.error('[catalog] insert', e2);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.status(201).json(data);
});

export default r;
