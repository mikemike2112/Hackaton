import { allPages, inBatches } from '../lib/pages.js';
import { demoPositions, openings, isDemoTest } from '../config/openings.js';
import { randomBytes } from 'node:crypto';
import { companies, interactiveCompany, withDemoJobs } from '../config/demoCompanies.js';
import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requestsOf } from './positions.js';

// La lista annunci resta pubblica. I dati personali richiedono la sessione Supabase.
// Mai company_id, test_id, token, email dei candidati nelle risposte.
const CODE = /^CLD-\d{4}-[0-9A-F]{6}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const fail = (res, where) => (e) => {
  console.error(`[boosts] ${where}`, e);
  res.status(500).json({ error: 'Errore database' });
};

async function resolveBoosts(user, code) {
  if (!user) return [];
  const db = supabase();
  const att = await allPages(() => {
    const query = db.from('attempts')
      .select('cert_code,candidate_name,score,submitted_at,positions(companies(name),tests(id,title,sector,pass_score,source_id))')
      .eq('candidate_id', user.id).not('cert_code', 'is', null).not('submitted_at', 'is', null).order('id');
    return code ? query.eq('cert_code', code) : query;
  });
  const ids = [...new Set(att.map(a => a.positions?.tests?.source_id).filter(Boolean))];
  const sources = await inBatches(ids, batch => db.from('tests').select('id,title,sector').in('id', batch).then(must));
  const bySource = new Map(sources.map(t => [t.id, t]));
  const out = [];
  for (const a of att) {
    const t = a.positions?.tests;
    if (!t || a.score === null || a.score < t.pass_score) continue;
    const s = bySource.get(t.source_id);
    out.push({
      code: a.cert_code,
      boost_id: t.source_id ?? t.id,
      title: s?.title ?? t.title,
      sector: s?.sector ?? t.sector,
      company_name: a.positions.companies?.name ?? '',
      candidate_name: a.candidate_name,
      score: a.score,
      issued_at: a.submitted_at,
    });
  }
  return out;
}

const r = Router();

// Recupero certificati storici per email (ex RPC claim_candidate_certificates): serve un login OTP recente
// e email confermata, uguale al profilo. Scritture solo da qui con service_role.
r.post('/candidates/claim', requireAuth, async (req, res) => {
  try {
  const { id, email, confirmed, amr } = req.user;
  const otp = amr.some((m) => m.method === 'otp' && Number(m.timestamp) >= Date.now() / 1000 - 900);
  if (!otp || !confirmed || !email) return res.json({ claimed: 0 });
  const db = supabase();
  if (!must(await db.from('candidate_profiles').select('id').eq('id', id).maybeSingle())) return res.json({ claimed: 0 });
  const rows = must(await db.from('attempts').update({ candidate_id: id })
    .is('candidate_id', null).ilike('email', email.replace(/[\\%_]/g, '\\$&'))
    .not('cert_code', 'is', null).not('submitted_at', 'is', null).select('id'));
  res.json({ claimed: rows.length });
  } catch (e) {
    fail(res, 'candidates-claim')(e);
  }
});

r.get('/boosts', requireAuth, async (req, res) => {
  try {
    res.json(await resolveBoosts(req.user));
  } catch (e) {
    fail(res, 'boosts')(e);
  }
});

r.get('/jobs', optionalAuth, async (req, res) => {
  try {
    const db = supabase();
    const [boosts, demos, pos] = await Promise.all([
      resolveBoosts(req.user),
      db.from('companies').select('id,name,vat,positions(count)').eq('status', 'active')
        .in('vat', [...companies, interactiveCompany].map(c => c.vat)).then(must),
      allPages(() => db.from('positions')
        .select('id,title,company_id,test_id,city,requirements,accepted_boosts,companies!inner(name),tests(sector)')
        .eq('companies.status', 'active').order('created_at', { ascending: false }).order('id')),
    ]);
    const byCompany = new Map(pos.map(p => [p.company_id, p.companies]));
    for (const demo of demos) byCompany.set(demo.id, demo);
    const sectors = new Map(pos.map(p => [p.test_id, p.tests?.sector]));
    for (const offer of demoPositions(demos, pos)) if (!pos.some(p => p.id === offer.id)) pos.push(offer);
    const ids = [...new Set(pos.flatMap(p => p.accepted_boosts ?? []))];
    const [cat, reqs] = await Promise.all([
      inBatches(ids, batch => db.from('tests').select('id,title').in('id', batch).then(must)),
      inBatches(boosts.map(b => b.code), batch => allPages(() => db.from('interview_requests')
        .select('position_id,status').in('cert_code', batch).order('id'))),
    ]);
    const titles = new Map(cat.map(t => [t.id, t.title]));
    const statuses = new Map(reqs.map(r => [r.position_id, r.status]));
    const jobs = pos.map((p) => {
      const opening = openings.find(o => o.id === p.id);
      const acc = p.accepted_boosts ?? [];
      return {
        id: p.id,
        ...(isDemoTest(byCompany.get(p.company_id), p) && { testOnly: true }),
        ...(opening && { opening: { brand: opening.brand, logo: opening.logo } }),
        title: p.title,
        company_name: byCompany.get(p.company_id)?.name ?? '',
        sector: sectors.get(p.test_id) ?? null,
        city: p.city,
        requirements: p.requirements,
        accepted_boosts: acc.map((id) => ({ id, title: titles.get(id) ?? '' })),
        matching_codes: boosts.filter((b) => acc.includes(b.boost_id)).map((b) => b.code),
        request_status: statuses.get(p.id) ?? null,
      };
    });
    const regular = withDemoJobs(jobs.filter(j => !j.opening), demos);
    res.json([...regular, ...jobs.filter(j => j.opening)]);
  } catch (e) {
    fail(res, 'jobs')(e);
  }
});

// Boost rilasciato da un test: il pacchetto d'origine (copia dal catalogo) o il test stesso
const boostOfTest = (t) => t.source_id ?? t.id;

// Un test (= un Boost) si fa una volta sola per candidato, da qualsiasi posizione lo proponga:
// tentativo non consegnato → si riprende lo stesso; già consegnato → 409.
async function startOnce(req, res, posId, allowed) {
  if (!UUID.test(posId) || openings.some(o => o.id === posId)) return res.status(404).json({ error: 'Posizione non trovata' });
  const db = supabase();
  const profile = must(await db.from('candidate_profiles').select('full_name').eq('id', req.user.id).maybeSingle());
  if (!profile) return res.status(403).json({ error: 'Profilo candidato richiesto' });
  const nm = typeof profile.full_name === 'string' ? profile.full_name.trim() : '';
  if (nm.length < 2 || nm.length > 80) return res.status(400).json({ error: 'Nome e cognome obbligatori (2-80 caratteri)' });
  const em = typeof req.user.email === 'string' ? req.user.email.trim().toLowerCase() : '';
  if (em.length > 200 || !EMAIL.test(em)) return res.status(400).json({ error: 'Email non valida' });
  const pos = must(await db.from('positions').select('id, companies!inner(name, status), tests!inner(id, source_id)').eq('id', posId).maybeSingle());
  if (!pos || pos.companies.status !== 'active' || !allowed(pos)) return res.status(404).json({ error: 'Posizione non trovata' });
  const boost = boostOfTest(pos.tests);

  // tentativi del candidato (per account e per email: anche gli inviti ricevuti) sullo stesso Boost
  const cols = 'token, started_at, submitted_at, expires_at, positions!inner(tests!inner(id, source_id))';
  const [byId, byEmail] = await Promise.all([
    db.from('attempts').select(cols).eq('candidate_id', req.user.id),
    db.from('attempts').select(cols).eq('email', em),
  ]);
  const same = [...must(byId), ...must(byEmail)].filter((a) => boostOfTest(a.positions.tests) === boost);
  if (same.some((a) => a.submitted_at)) return res.status(409).json({ error: 'Hai già fatto questo test: ogni Boost si può ottenere una volta sola.' });
  const open = same.find((a) => a.started_at || Date.parse(a.expires_at) > Date.now());
  if (open) return res.json({ token: open.token }); // ripresa, anche da un altro dispositivo

  const token = randomBytes(24).toString('base64url');
  must(await db.from('attempts').insert({
    candidate_id: req.user.id, position_id: pos.id, email: em, token, candidate_name: nm,
    expires_at: new Date(Date.now() + 72 * 3600_000).toISOString(),
  }).select('id'));
  res.status(201).json({ token });
}

// Quiz interattivo demo: parte subito dalla card (niente richiesta), ma una volta sola come ogni test.
r.post('/jobs/:id/demo', requireAuth, (req, res) =>
  startOnce(req, res, req.params.id, (pos) => pos.companies.name === interactiveCompany.name).catch(fail(res, 'demo')));

r.post('/jobs/:id/apply', requireAuth, (req, res) =>
  startOnce(req, res, req.params.id, () => true).catch(fail(res, 'apply')));

r.post('/interview-requests', requireAuth, async (req, res) => {
  try {
    const email = req.user.email;
    const { position_id, cert_code, message = null } = req.body ?? {};
    if (typeof cert_code !== 'string' || !CODE.test(cert_code)) return res.status(404).json({ error: 'Certificato non valido' });
    if (typeof position_id !== 'string' || !UUID.test(position_id)) return res.status(404).json({ error: 'Posizione non trovata' });
    if (typeof email !== 'string' || email.length > 200 || !EMAIL.test(email.trim())) return res.status(400).json({ error: 'Email non valida' });
    if (message !== null && (typeof message !== 'string' || message.length > 500)) {
      return res.status(400).json({ error: 'message: massimo 500 caratteri' });
    }
    const [boost] = await resolveBoosts(req.user, cert_code);
    if (!boost) return res.status(404).json({ error: 'Certificato non valido' });
    const db = supabase();
    const offer = openings.find(o => o.id === position_id);
    let pos = must(await db.from('positions').select('*').eq('id', position_id).maybeSingle());
    // Materializza solo la posizione richiesta, senza modificare i test o le posizioni esistenti.
    if (!pos && offer) {
      const company = must(await db.from('companies').select('id,name,vat')
        .eq('vat', offer.company.vat).eq('name', offer.company.name).eq('status', 'active').maybeSingle());
      if (!company) return res.status(404).json({ error: 'Azienda non disponibile' });
      const sources = must(await db.from('positions').select('company_id,title,test_id,accepted_boosts')
        .eq('company_id', company.id).eq('title', offer.source));
      const row = demoPositions([company], sources).find(p => p.id === position_id);
      if (!row?.accepted_boosts.includes(boost.boost_id)) return res.status(403).json({ error: 'Boost non idoneo' });
      must(await db.from('positions').upsert(row, { onConflict: 'id', ignoreDuplicates: true }));
      pos = must(await db.from('positions').select('*').eq('id', position_id).eq('company_id', company.id).single());
    }
    const co = pos && must(await db.from('companies').select('status,vat,name').eq('id', pos.company_id).single());
    if (isDemoTest(co, pos)) {
      return res.status(403).json({ error: 'Seleziona un’offerta di lavoro nella sezione Colloqui' });
    }
    if (!pos || co.status !== 'active') return res.status(404).json({ error: 'Posizione non trovata' });
    if (!(pos.accepted_boosts ?? []).includes(boost.boost_id)) {
      return res.status(403).json({ error: 'Questo boost non è accettato per la posizione' });
    }
    const { data, error } = await supabase().from('interview_requests').insert({
      position_id, cert_code, candidate_name: boost.candidate_name, email: email.trim().toLowerCase(), message: message?.trim() || null,
    }).select('*').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'Richiesta già inviata' });
    if (error) throw error;
    res.status(201).json({
      id: data.id, position_id, position_title: pos.title, cert_code, boost_title: boost.title,
      candidate_name: data.candidate_name, email: data.email, message: data.message,
      status: data.status, created_at: data.created_at,
    });
  } catch (e) {
    fail(res, 'interview-request')(e);
  }
});

r.patch('/interview-requests/:id', requireAuth, async (req, res) => {
  try {
    const { status } = req.body ?? {};
    if (status !== 'accepted' && status !== 'declined') return res.status(400).json({ error: 'status deve essere accepted o declined' });
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'Richiesta non trovata' });
    const ir = must(await supabase().from('interview_requests').select('id, position_id').eq('id', req.params.id).maybeSingle());
    const pos = ir && must(await supabase().from('positions').select('*').eq('id', ir.position_id).eq('company_id', req.user.id).maybeSingle());
    if (!pos) return res.status(404).json({ error: 'Richiesta non trovata' });
    must(await supabase().from('interview_requests').update({ status }).eq('id', ir.id).select('id'));
    res.json((await requestsOf([pos])).find((x) => x.id === ir.id));
  } catch (e) {
    fail(res, 'interview-patch')(e);
  }
});

r.get('/messages', requireAuth, async (req, res) => {
  try {
    const codes = (await resolveBoosts(req.user)).map((b) => b.code);
    if (!codes.length) return res.json([]);
    const rows = must(await supabase().from('messages').select('id, company_name, body, from_company, sent_at')
      .in('cert_code', codes).order('sent_at', { ascending: true }));
    res.json(rows);
  } catch (e) {
    fail(res, 'messages')(e);
  }
});

export default r;
