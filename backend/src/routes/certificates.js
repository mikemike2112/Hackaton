import { Router } from 'express';
import { supabase } from '../lib/supabase.js';

// PUBBLICO (nessuna auth): il codice è la credenziale. Mai email, token, answers, company_id.
const CODE = /^CLD-\d{4}-[0-9A-F]{6}$/;
const notFound = (res) => res.status(404).json({ error: 'Certificato non trovato' });
const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const r = Router();

r.get('/certificates/:code', async (req, res) => {
  try {
    if (!CODE.test(req.params.code)) return notFound(res);
    const a = must(await supabase().from('attempts')
      .select('cert_code, candidate_name, score, started_at, submitted_at, co2_g, position_id')
      .eq('cert_code', req.params.code).maybeSingle());
    if (!a) return notFound(res);
    const pos = must(await supabase().from('positions').select('test_id, company_id').eq('id', a.position_id).single());
    const [test, company] = await Promise.all([
      supabase().from('tests').select('title, sector, pass_score').eq('id', pos.test_id).single().then(must),
      supabase().from('companies').select('name').eq('id', pos.company_id).single().then(must),
    ]);
    if (a.score < test.pass_score) return notFound(res);
    res.json({
      code: a.cert_code,
      candidate_name: a.candidate_name,
      test_title: test.title,
      sector: test.sector,
      company_name: company.name,
      score: a.score,
      pass_score: test.pass_score,
      duration_ms: a.started_at && a.submitted_at ? new Date(a.submitted_at) - new Date(a.started_at) : null,
      issued_at: a.submitted_at,
      co2_g: a.co2_g,
    });
  } catch (e) {
    console.error('[certificates]', e);
    res.status(500).json({ error: 'Errore database' });
  }
});

export default r;
