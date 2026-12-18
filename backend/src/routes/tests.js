import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { playableQuestions, stripSolutions } from '../lib/questions.js';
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
  res.json(data.map(t => {
    const questions = playableQuestions(t.questions);
    return t.company_id === null
      ? { ...t, price: null, questions: stripSolutions(questions) }
      : { ...t, questions };
  }));
});

const fail = (res, where) => (e) => {
  console.error(`[tests] ${where}`, e);
  res.status(500).json({ error: 'Errore database' });
};
const must = ({ data, error }) => { if (error) throw error; return data; };
const own = (media, companyId) => String(media).startsWith(`${companyId}/`) && !String(media).includes('..');

// Stesse regole per creazione e modifica. Ritorna [status, messaggio] o null.
function checkBody(body, company) {
  const invalid = validateTest(body);
  if (invalid) return [400, invalid];
  // media: file del catalogo, URL http(s) o file caricato dall'azienda stessa (mai i file di altre aziende: il backend li firmerebbe)
  const ok = (m) => m == null || String(m).startsWith('catalog/') || /^https?:\/\//.test(m) || own(m, company.id);
  const foreign = body.questions.findIndex((q) => ![q.media, q.layer].every(ok));
  if (foreign !== -1) return [400, `Domanda ${foreign + 1}: media non valido`];
  const bad = disallowedTypes(body.questions, company.plan);
  if (bad.length) return [403, `Il piano ${company.plan} non ammette: ${bad.join(', ')}`];
  return null;
}

// Test proprio o null (id non uuid = null)
async function ownTest(id, companyId) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return must(await supabase().from('tests').select('*').eq('id', id).eq('company_id', companyId).maybeSingle());
}

// Cancella dal bucket i video dell'azienda che nessun suo test usa più: quelli appena tolti (dropped)
// e quelli caricati e mai salvati da più di 2 ore (un builder aperto non perde il video appena caricato).
async function pruneMedia(companyId, dropped = []) {
  const bucket = supabase().storage.from('media');
  const { data: files, error } = await bucket.list(companyId, { limit: 1000 });
  if (error) return console.warn('[tests] pruneMedia list', error.message);
  const tests = must(await supabase().from('tests').select('questions').eq('company_id', companyId));
  const used = new Set(tests.flatMap((t) => t.questions.map((q) => q.media).filter(Boolean)));
  const old = Date.now() - 2 * 3600_000;
  const gone = files.map((f) => ({ path: `${companyId}/${f.name}`, at: Date.parse(f.created_at) }))
    .filter((f) => !used.has(f.path) && (dropped.includes(f.path) || f.at < old)).map((f) => f.path);
  if (gone.length) {
    const { error: e2 } = await bucket.remove(gone);
    if (e2) console.warn('[tests] pruneMedia remove', e2.message);
  }
}

r.post('/tests', requireAuth, requireActiveCompany, async (req, res) => {
  const bad = checkBody(req.body, req.company);
  if (bad) return res.status(bad[0]).json({ error: bad[1] });
  const { data, error } = await supabase().from('tests')
    .insert({ ...normalizeTest(req.body), company_id: req.company.id, price: null }).select().single();
  if (error) {
    console.error('[tests] insert', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.status(201).json(data);
});

// Modifica di un test proprio. Bloccata se un candidato l'ha già iniziato: risposte e certificati
// si riferiscono alle domande di allora (meglio crearne uno nuovo).
r.patch('/tests/:id', requireAuth, requireActiveCompany, async (req, res) => {
  try {
    const t = await ownTest(req.params.id, req.company.id);
    if (!t) return res.status(404).json({ error: 'Test non trovato' });
    const bad = checkBody(req.body, req.company);
    if (bad) return res.status(bad[0]).json({ error: bad[1] });
    const pos = must(await supabase().from('positions').select('id').eq('test_id', t.id));
    if (pos.length) {
      const started = must(await supabase().from('attempts').select('id').in('position_id', pos.map((p) => p.id))
        .not('started_at', 'is', null).limit(1));
      if (started.length) return res.status(409).json({ error: 'Test già svolto da almeno un candidato: non si può modificare. Creane uno nuovo.' });
    }
    const data = must(await supabase().from('tests').update(normalizeTest(req.body)).eq('id', t.id).select().single());
    const now = new Set(data.questions.map((q) => q.media));
    await pruneMedia(req.company.id, t.questions.map((q) => q.media).filter((m) => m && !now.has(m) && own(m, req.company.id)));
    res.json(data);
  } catch (e) {
    fail(res, 'patch')(e);
  }
});

// Eliminazione di un test proprio, solo se nessuna posizione lo usa (come test o come boost accettato):
// altrimenti si perderebbero posizioni, tentativi e certificati.
r.delete('/tests/:id', requireAuth, requireActiveCompany, async (req, res) => {
  try {
    const t = await ownTest(req.params.id, req.company.id);
    if (!t) return res.status(404).json({ error: 'Test non trovato' });
    const pos = must(await supabase().from('positions').select('title, test_id, accepted_boosts').eq('company_id', req.company.id));
    const users = pos.filter((p) => p.test_id === t.id || (p.accepted_boosts ?? []).includes(t.id)).map((p) => `«${p.title}»`);
    if (users.length) return res.status(409).json({ error: `Test usato dalle posizioni ${users.join(', ')}: non si può eliminare.` });
    must(await supabase().from('tests').delete().eq('id', t.id));
    await pruneMedia(req.company.id, t.questions.map((q) => q.media).filter((m) => m && own(m, req.company.id)));
    res.json({ ok: true });
  } catch (e) {
    fail(res, 'delete')(e);
  }
});

export default r;
