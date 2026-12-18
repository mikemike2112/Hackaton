import { randomBytes } from 'node:crypto';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { Router } from 'express';
import { playableQuestions, isOpen, scoreAttempt, stripSolutions } from '../lib/questions.js';
import { getEnergyState } from '../lib/energy.js';
import { supabase } from '../lib/supabase.js';

// Auth = token nel path (nessun requireAuth): il token è la credenziale.
const dbError = (res, where, error) => {
  console.error(`[attempts] ${where}`, error);
  res.status(500).json({ error: 'Errore database' });
};
const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

// Wrapper: errori DB/inattesi → 500
const h = (where, fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    dbError(res, where, e);
  }
};

// {attempt, test} dal token o null
async function loadAttempt(token) {
  // Un solo round trip per tentativo, posizione e test, anche durante l'autosalvataggio.
  const row = must(await supabase().from('attempts')
    .select('*, position:positions(test:tests(id,title,duration_sec,pass_score,questions))')
    .eq('token', token).maybeSingle());
  if (!row) return null;
  const { position, ...attempt } = row;
  const test = position.test;
  if (!attempt.submitted_at) test.questions = playableQuestions(test.questions);
  return { attempt, test };
}

// CLD-AAAA-XXXXXX (6 hex maiuscoli)
const newCertCode = () => `CLD-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`;
const passed = (a, test) => a.score >= test.pass_score;

// Consegna: punteggio + energia. Idempotente (update solo se submitted_at è null).
async function finalize(attempt, test) {
  if (attempt.submitted_at) return attempt;
  const now = Date.now();
  const end = attempt.deadline ? Math.min(now, new Date(attempt.deadline).getTime()) : now;
  const durH = Math.max(0, end - new Date(attempt.started_at).getTime()) / 3.6e6;
  const wh = durH * Number(process.env.SESSION_POWER_W || 3);
  const green = getEnergyState().mode !== 'FAILOVER'; // inverter simulato (D27): FAILOVER → rete
  const co2 = green ? 0 : (wh / 1000) * Number(process.env.GRID_CO2_G_PER_KWH || 250);
  const round4 = (n) => Math.round(n * 1e4) / 1e4; // 4 decimali: i test brevi consumano frazioni di Wh
  const score = scoreAttempt(test.questions, attempt.answers);
  const fields = {
    score,
    submitted_at: new Date(end).toISOString(),
    energy_wh: round4(wh),
    co2_g: round4(co2),
  };
  // superato → codice certificato; collisione sul unique (23505) → rigenera, max 3 tentativi
  let upd;
  for (let i = 0; ; i++) {
    const row = score >= test.pass_score ? { ...fields, cert_code: newCertCode() } : fields;
    const { data, error } = await supabase().from('attempts').update(row)
      .eq('id', attempt.id).is('submitted_at', null).select().maybeSingle();
    if (error?.code === '23505' && i < 2) continue;
    if (error) throw error;
    upd = data;
    break;
  }
  if (upd) return upd;
  // consegnato in parallelo: rileggi
  return must(await supabase().from('attempts').select('*').eq('id', attempt.id).single());
}

// URL firmati per i media in Storage; http(s) lasciati invariati. Errore → media invariato.
async function signMedia(questions, deadline, durationSec) {
  const ms = deadline ? new Date(deadline).getTime() - Date.now() : durationSec * 1000;
  const secs = Math.round(Math.max(600, ms / 1000 + 600));
  const sign = async (path) => {
    if (!path || /^https?:\/\//.test(path)) return path;
    const { data, error } = await supabase().storage.from('media').createSignedUrl(path, secs);
    if (error || !data?.signedUrl) {
      console.warn('[attempts] signed url fallito:', path, error?.message);
      return path;
    }
    return data.signedUrl;
  };
  // Lo sfondo della stanza è condiviso da più oggetti.
  const signed = new Map();
  function signOnce(path) {
    if (!signed.has(path)) signed.set(path, sign(path));
    return signed.get(path);
  }
  // media + livello dell'oggetto della scena
  return Promise.all(questions.map(async (q) => {
    const out = { ...q };
    for (const k of ['media', 'layer']) if (q[k]) out[k] = await signOnce(q[k]);
    return out;
  }));
}

// Valida v per tipo di domanda
function validValue(q, v) {
  switch (q.type) {
    case 'mc':
    case 'video_mc':
    case 'image_mc': return Number.isInteger(v) && v >= 0 && v < q.options.length;
    case 'tf':
    case 'image_tf': return typeof v === 'boolean';
    case 'scene': return isOpen(q)
      ? typeof v === 'string' && v.trim().length > 0 && v.length <= 2000
      : Number.isInteger(v) && v >= 0 && v < q.options.length;
    case 'video_spot': return typeof v === 'number' && Number.isFinite(v) && v >= 0;
    default: return false;
  }
}

const notFound = (res) => res.status(404).json({ error: 'Invito non trovato' });
const expired = (a) => !a.started_at && new Date(a.expires_at) < new Date();
const notStarted = (res) => res.status(409).json({ error: 'Test non iniziato' });

const r = Router();

r.get('/attempts/:token', optionalAuth, h('get', async (req, res) => {
  const found = await loadAttempt(req.params.token);
  if (!found) return notFound(res);
  let { attempt } = found;
  const { test } = found;
  if (expired(attempt)) return res.status(410).json({ error: 'Invito scaduto' });
  // tempo scaduto e non consegnato → chiusura automatica
  if (attempt.started_at && !attempt.submitted_at && new Date(attempt.deadline) < new Date()) {
    attempt = await finalize(attempt, test);
  }
  res.json({
    linked: !!req.user && req.user.id === attempt.candidate_id,
    title: test.title,
    duration_sec: test.duration_sec,
    started_at: attempt.started_at,
    deadline: attempt.deadline,
    submitted_at: attempt.submitted_at,
    questions: await signMedia(stripSolutions(test.questions), attempt.deadline, test.duration_sec),
    answers: attempt.answers,
    // esito noto solo dopo la consegna; mai il punteggio numerico (D8)
    passed: attempt.submitted_at ? passed(attempt, test) : null,
    cert_code: attempt.submitted_at ? attempt.cert_code : null,
    now: new Date().toISOString(), // il client calcola la differenza di orologio
  });
}));

r.post('/attempts/:token/start', optionalAuth, h('start', async (req, res) => {
  const found = await loadAttempt(req.params.token);
  if (!found) return notFound(res);
  let { attempt } = found;
  if (expired(attempt)) return res.status(410).json({ error: 'Invito scaduto' });
  if (!attempt.started_at) {
    // collega l'account solo su richiesta esplicita (link: true) e con auth valida: dispositivi condivisi
    const candidate = req.body?.link === true && !attempt.candidate_id && req.user && (!attempt.email || attempt.email.toLowerCase() === req.user.email?.toLowerCase())
      ? must(await supabase().from('candidate_profiles').select('id, full_name').eq('id',req.user.id).maybeSingle()) : null;
    let name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (candidate && !name) name = candidate.full_name; // collegato senza nome digitato → nome del profilo
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ error: 'Nome e cognome obbligatori (2-80 caratteri)' });
    }
    const now = Date.now();
    const upd = must(await supabase().from('attempts').update({
      started_at: new Date(now).toISOString(),
      deadline: new Date(now + found.test.duration_sec * 1000).toISOString(),
      candidate_name: attempt.candidate_id ? attempt.candidate_name : name,
      ...(candidate ? { candidate_id: candidate.id } : {}),
    }).eq('id', attempt.id).is('started_at', null).select().maybeSingle());
    // start concorrente: rileggi i valori esistenti
    attempt = upd ?? must(await supabase().from('attempts').select('*').eq('id', attempt.id).single());
  }
  res.json({ started_at: attempt.started_at, deadline: attempt.deadline, linked: !!req.user && req.user.id === attempt.candidate_id });
}));

// Il token prova il possesso del test: chi ha fatto un invito anonimo può collegare il Boost al profilo.
r.post('/attempts/:token/claim', requireAuth, h('claim', async (req, res) => {
  const found = await loadAttempt(req.params.token);
  if (!found) return notFound(res);
  const { attempt, test } = found;
  if (!attempt.submitted_at || !attempt.cert_code || !passed(attempt, test)) {
    return res.status(409).json({ error: 'Test non superato o non consegnato' });
  }
  if (attempt.candidate_id === req.user.id) return res.json({ ok: true });
  if (attempt.candidate_id) return res.status(409).json({ error: 'Test già collegato a un altro profilo' });
  if (attempt.email && attempt.email.toLowerCase() !== req.user.email?.toLowerCase()) {
    return res.status(403).json({ error: 'Accedi con l’indirizzo a cui è stato inviato il test.' });
  }
  const profile = must(await supabase().from('candidate_profiles').select('id').eq('id', req.user.id).maybeSingle());
  if (!profile) return res.status(403).json({ error: 'Serve un profilo candidato' });
  const upd = must(await supabase().from('attempts').update({ candidate_id: req.user.id })
    .eq('id', attempt.id).is('candidate_id', null).select('id').maybeSingle());
  if (!upd) return res.status(409).json({ error: 'Test già collegato a un altro profilo' });
  res.json({ ok: true });
}));

r.patch('/attempts/:token/answers', h('answers', async (req, res) => {
  const found = await loadAttempt(req.params.token);
  if (!found) return notFound(res);
  const { question_id, answer } = req.body ?? {};
  const q = found.test.questions.find((x) => x.id === question_id);
  if (!q) return res.status(400).json({ error: 'Domanda inesistente' });
  const { v, ms } = answer ?? {};
  if (!validValue(q, v)) return res.status(400).json({ error: 'Risposta non valida' });
  if (!Number.isInteger(ms) || ms < 0) return res.status(400).json({ error: 'ms deve essere un intero >= 0' });
  if (!found.attempt.started_at) return notStarted(res);
  const { data, error } = await supabase().rpc('save_answer', {
    p_token: req.params.token, p_question_id: q.id, p_answer: { v, ms },
  });
  if (error) return dbError(res, 'save_answer', error);
  if (data === false) return res.status(409).json({ error: 'Test scaduto o già consegnato' });
  res.json({ ok: true });
}));

r.post('/attempts/:token/tab-switch', h('tab-switch', async (req, res) => {
  const found = await loadAttempt(req.params.token);
  if (!found) return notFound(res);
  const { error } = await supabase().rpc('add_tab_switch', { p_token: req.params.token });
  if (error) return dbError(res, 'add_tab_switch', error);
  res.json({ ok: true });
}));

// Accettato anche dopo la deadline (submitted_at = min(now, deadline)). Mai restituire lo score (solo esito + codice certificato).
r.post('/attempts/:token/submit', h('submit', async (req, res) => {
  const found = await loadAttempt(req.params.token);
  if (!found) return notFound(res);
  if (!found.attempt.started_at) return notStarted(res);
  const done = await finalize(found.attempt, found.test);
  res.json({ submitted_at: done.submitted_at, passed: passed(done, found.test), cert_code: done.cert_code });
}));

export default r;
