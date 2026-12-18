import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const dbError = (res, where, error) => {
  console.error(`[positions] ${where}`, error);
  res.status(500).json({ error: 'Errore database' });
};

// Posizione dell'azienda o null (id non uuid = null). Lancia sugli altri errori DB.
async function ownPosition(id, companyId) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null; // pentest B3: id malformati → 404, non 500
  const { data, error } = await supabase().from('positions').select('*')
    .eq('id', id).eq('company_id', companyId).maybeSingle();
  if (error && error.code !== '22P02') throw error;
  return data ?? null;
}

// InterviewRequest[] delle posizioni date (già verificate), più recenti prima.
// Esportata: la usa anche PATCH /interview-requests/:id (boosts.js).
export async function requestsOf(positions) {
  const must = ({ data, error }) => { if (error) throw error; return data; };
  const rows = must(await supabase().from('interview_requests').select('*')
    .in('position_id', positions.map((p) => p.id)).order('created_at', { ascending: false }));
  if (!rows.length) return [];
  const att = must(await supabase().from('attempts').select('cert_code, position_id').in('cert_code', rows.map((x) => x.cert_code)));
  const certPos = must(await supabase().from('positions').select('id, test_id').in('id', att.map((a) => a.position_id)));
  const tests = must(await supabase().from('tests').select('id, title, source_id').in('id', certPos.map((p) => p.test_id)));
  const srcIds = tests.map((t) => t.source_id).filter(Boolean);
  const src = srcIds.length ? must(await supabase().from('tests').select('id, title').in('id', srcIds)) : [];
  const title = (code) => {
    const t = tests.find((x) => x.id === certPos.find((p) => p.id === att.find((a) => a.cert_code === code)?.position_id)?.test_id);
    return src.find((x) => x.id === t?.source_id)?.title ?? t?.title ?? '';
  };
  return rows.map((x) => ({
    id: x.id, position_id: x.position_id, position_title: positions.find((p) => p.id === x.position_id).title,
    cert_code: x.cert_code, boost_title: title(x.cert_code), candidate_name: x.candidate_name,
    email: x.email, message: x.message, status: x.status, created_at: x.created_at,
  }));
}

const r = Router();

r.get('/positions', requireAuth, async (req, res) => {
  const { data, error } = await supabase().from('positions').select('*')
    .eq('company_id', req.user.id).order('created_at');
  if (error) return dbError(res, 'list', error);
  res.json(data);
});

r.post('/positions', requireAuth, requireActiveCompany, async (req, res) => {
  const { title, test_id } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Titolo obbligatorio' });
  const { accepted_boosts = [], requirements = null, city = null } = req.body ?? {};
  if (!Array.isArray(accepted_boosts) || accepted_boosts.length > 10 || accepted_boosts.some((x) => typeof x !== 'string' || !UUID.test(x))) {
    return res.status(400).json({ error: 'accepted_boosts: massimo 10 id di test (catalogo o propri)' });
  }
  if (requirements !== null && (typeof requirements !== 'string' || requirements.length > 200)) {
    return res.status(400).json({ error: 'requirements: massimo 200 caratteri' });
  }
  if (city !== null && (typeof city !== 'string' || city.length > 80)) {
    return res.status(400).json({ error: 'city: massimo 80 caratteri' });
  }
  const boosts = [...new Set(accepted_boosts.map((x) => x.toLowerCase()))];
  if (boosts.length) {
    // boost accettati: pacchetti del catalogo o test propri (boost personalizzati)
    const { data: cat, error: e0 } = await supabase().from('tests').select('id')
      .in('id', boosts).or(`company_id.is.null,company_id.eq.${req.company.id}`);
    if (e0) return dbError(res, 'boosts', e0);
    if (cat.length !== boosts.length) return res.status(400).json({ error: 'accepted_boosts: test non presente nel catalogo né tra i tuoi' });
  }
  const { data: t, error } = await supabase().from('tests').select('id, company_id').eq('id', test_id ?? '').maybeSingle();
  if (error && error.code !== '22P02') return dbError(res, 'test', error);
  if (!t) return res.status(404).json({ error: 'Test non trovato' });
  if (t.company_id === null) return res.status(400).json({ error: 'Test del catalogo: acquistalo prima' });
  if (t.company_id !== req.company.id) return res.status(404).json({ error: 'Test non trovato' });
  // ogni colloquio richiede un Boost: se l'azienda non ne sceglie, vale quello rilasciato dal suo test
  const required = boosts.length ? boosts : [t.id];
  const { data, error: e2 } = await supabase().from('positions')
    .insert({
      company_id: req.company.id, test_id: t.id, title: title.trim(), accepted_boosts: required,
      requirements: requirements?.trim() || null, city: city?.trim() || null,
    }).select().single();
  if (e2) return dbError(res, 'insert', e2);
  res.status(201).json(data);
});

// Richieste di colloquio ricevute per la posizione, con titolo del boost (pacchetto di catalogo se il test ne deriva)
r.get('/positions/:id/requests', requireAuth, async (req, res) => {
  try {
    const pos = await ownPosition(req.params.id, req.user.id);
    if (!pos) return res.status(404).json({ error: 'Posizione non trovata' });
    res.json(await requestsOf([pos]));
  } catch (e) {
    dbError(res, 'requests', e);
  }
});

r.post('/positions/:id/invites', requireAuth, requireActiveCompany, async (req, res) => {
  try {
    const pos = await ownPosition(req.params.id, req.company.id);
    if (!pos) return res.status(404).json({ error: 'Posizione non trovata' });
    // { count }: N link anonimi (il nome lo scrive il candidato allo start). { emails }: compatibilità.
    const { emails, count, expires_in_h = 72 } = req.body ?? {};
    let clean;
    if (emails === undefined) {
      if (!Number.isInteger(count) || count < 1 || count > 50) {
        return res.status(400).json({ error: 'count deve essere un intero tra 1 e 50' });
      }
      clean = Array(count).fill(''); // email NOT NULL nello schema: '' = nessuna email
    } else {
      if (!Array.isArray(emails) || emails.length < 1 || emails.length > 50) {
        return res.status(400).json({ error: 'Servono da 1 a 50 email' });
      }
      clean = emails.map((e) => (typeof e === 'string' ? e.trim() : ''));
      const badEmail = clean.find((e) => !EMAIL.test(e));
      if (badEmail !== undefined) return res.status(400).json({ error: `Email non valida: ${badEmail}` });
    }
    if (!Number.isInteger(expires_in_h) || expires_in_h < 1 || expires_in_h > 720) {
      return res.status(400).json({ error: 'expires_in_h deve essere un intero tra 1 e 720' });
    }
    const expires_at = new Date(Date.now() + expires_in_h * 3600_000).toISOString();
    const rows = clean.map((e) => ({
      position_id: pos.id,
      email: e.toLowerCase(),
      token: randomBytes(24).toString('base64url'),
      expires_at,
    }));
    const { error } = await supabase().from('attempts').insert(rows);
    if (error) return dbError(res, 'invites', error);
    const base = (process.env.PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/+$/, '');
    res.status(201).json(rows.map((x) => ({ email: x.email, link: `${base}/t/${x.token}` })));
  } catch (e) {
    dbError(res, 'invites', e);
  }
});

// Risultati: niente token né answers
r.get('/positions/:id/results', requireAuth, async (req, res) => {
  try {
    const pos = await ownPosition(req.params.id, req.user.id);
    if (!pos) return res.status(404).json({ error: 'Posizione non trovata' });
    const { data, error } = await supabase().from('attempts')
      .select('email, candidate_name, cert_code, score, started_at, submitted_at, tab_switches, co2_g').eq('position_id', pos.id);
    if (error) return dbError(res, 'results', error);
    const rows = data.map((a) => ({
      email: a.email,
      candidate_name: a.candidate_name,
      cert_code: a.cert_code,
      score: a.score,
      submitted_at: a.submitted_at,
      duration_ms: a.started_at && a.submitted_at ? new Date(a.submitted_at) - new Date(a.started_at) : null,
      tab_switches: a.tab_switches,
      co2_g: a.co2_g,
    }));
    // score desc, null in fondo; a parità submitted_at asc
    rows.sort((a, b) => (a.score === null) - (b.score === null) || (b.score ?? 0) - (a.score ?? 0)
      || String(a.submitted_at).localeCompare(String(b.submitted_at)));
    res.json(rows);
  } catch (e) {
    dbError(res, 'results', e);
  }
});

export default r;
