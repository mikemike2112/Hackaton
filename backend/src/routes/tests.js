import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { stripSolutions } from '../lib/questions.js';
import { disallowedTypes, normalizeTest, validateTest } from '../lib/validateTest.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

const r = Router();

// Propri test completi + catalogo (company_id null) senza soluzioni (D19)
r.get('/tests', requireAuth, async (req, res) => {
  const { data, error } = await supabase().from('tests').select('*')
    .or(`company_id.eq.${req.user.id},company_id.is.null`).order('created_at');
  if (error) {
    console.error('[tests] list', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.json(data.map((t) => (t.company_id === null ? { ...t, questions: stripSolutions(t.questions) } : t)));
});

r.post('/tests', requireAuth, requireActiveCompany, async (req, res) => {
  const invalid = validateTest(req.body);
  if (invalid) return res.status(400).json({ error: invalid });
  // video: URL http(s) o file caricato dall'azienda stessa (mai i file di altre aziende: il backend li firmerebbe)
  const foreign = req.body.questions.findIndex((q) => q.media != null
    && !/^https?:\/\//.test(q.media) && !(String(q.media).startsWith(`${req.company.id}/`) && !String(q.media).includes('..')));
  if (foreign !== -1) return res.status(400).json({ error: `Domanda ${foreign + 1}: video non valido` });
  const bad = disallowedTypes(req.body.questions, req.company.plan);
  if (bad.length) return res.status(403).json({ error: `Il piano ${req.company.plan} non ammette: ${bad.join(', ')}` });
  const { data, error } = await supabase().from('tests')
    .insert({ ...normalizeTest(req.body), company_id: req.company.id, price: null }).select().single();
  if (error) {
    console.error('[tests] insert', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.status(201).json(data);
});

export default r;
