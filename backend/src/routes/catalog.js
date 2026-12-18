import { Router } from 'express';
import { playableQuestions } from '../lib/questions.js';
import { PLANS } from '../config/plans.js';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

const r = Router();

// I modelli del catalogo sono inclusi in Pro. Il percorso storico resta compatibile.
r.post('/catalog/:id/buy', requireAuth, requireActiveCompany, async (req, res) => {
  if (!PLANS[req.company.plan].catalog) {
    return res.status(403).json({ error: 'Il catalogo richiede il piano Pro' });
  }
  const { data: t, error } = await supabase().from('tests').select('*')
    .eq('id', req.params.id).is('company_id', null).maybeSingle();
  if (error && error.code !== '22P02') { // 22P02 = id non è un uuid
    console.error('[catalog] select', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  if (!t) return res.status(404).json({ error: 'Test del catalogo non trovato' });
  const previous = await supabase().from('tests').select('id')
    .eq('company_id', req.company.id).eq('source_id', t.id).limit(1);
  if (previous.error) return res.status(500).json({ error: 'Errore database' });
  if (previous.data.length) return res.status(409).json({ error: 'Modello già aggiunto' });
  const { data, error: e2 } = await supabase().from('tests').insert({
    company_id: req.company.id,
    source_id: t.id, // pacchetto d'origine: identità del boost
    title: t.title,
    sector: t.sector,
    duration_sec: t.duration_sec,
    pass_score: t.pass_score,
    questions: playableQuestions(t.questions),
    price: null,
  }).select().single();
  if (e2) {
    console.error('[catalog] insert', e2);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.status(201).json(data);
});

export default r;
