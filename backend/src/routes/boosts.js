import { randomBytes } from 'node:crypto';
import { interactiveCompany, withDemoJobs } from '../config/demoCompanies.js';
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
  const query = db.from('attempts')
    .select('cert_code, candidate_name, score, submitted_at, position_id').eq('candidate_id', user.id)
    .not('cert_code', 'is', null).not('submitted_at', 'is', null);
  const att = must(await (code ? query.eq('cert_code', code) : query));
  if (!att.length) return [];
  const pos = must(await db.from('positions').select('id, test_id, company_id').in('id', att.map((a) => a.position_id)));
  const tests = must(await db.from('tests').select('id, title, sector, pass_score, source_id').in('id', pos.map((p) => p.test_id)));
  const srcIds = [...new Set(tests.map((t) => t.source_id).filter(Boolean))];
  const [src, comps] = await Promise.all([
    srcIds.length ? db.from('tests').select('id, title, sector').in('id', srcIds).then(must) : [],
    db.from('companies').select('id, name').in('id', pos.map((p) => p.company_id)).then(must),
  ]);
  const out = [];
  for (const a of att) {
    const p = pos.find((x) => x.id === a.position_id);
    const t = tests.find((x) => x.id === p?.test_id);
    if (!t || a.score === null || a.score < t.pass_score) continue;
    const s = src.find((x) => x.id === t.source_id); // pacchetto di catalogo d'origine
    out.push({
      code: a.cert_code,
      boost_id: t.source_id ?? t.id,
      title: s?.title ?? t.title,
      sector: s?.sector ?? t.sector,
      company_name: comps.find((c) => c.id === p.company_id)?.name ?? '',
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
    const boosts = await resolveBoosts(req.user);
    const comps = must(await db.from('companies').select('id, name, vat, positions(count)').eq('status', 'active'));
    if (!comps.length) return res.json([]);
    const pos = must(await db.from('positions').select('id, title, company_id, test_id, city, requirements, accepted_boosts')
      .in('company_id', comps.map((c) => c.id)).order('created_at', { ascending: false }).limit(50));
    const ids = [...new Set(pos.flatMap((p) => p.accepted_boosts ?? []))];
    const [cat, tests, reqs] = await Promise.all([
      ids.length ? db.from('tests').select('id, title').in('id', ids).then(must) : [],
      pos.length ? db.from('tests').select('id, sector').in('id', pos.map((p) => p.test_id)).then(must) : [],
      boosts.length && pos.length
        ? db.from('interview_requests').select('position_id, cert_code, status')
          .in('position_id', pos.map((p) => p.id)).in('cert_code', boosts.map((b) => b.code)).then(must)
        : [],
    ]);
    const jobs = pos.map((p) => {
      const acc = p.accepted_boosts ?? [];
      return {
        id: p.id,
        title: p.title,
        company_name: comps.find((c) => c.id === p.company_id)?.name ?? '',
        sector: tests.find((t) => t.id === p.test_id)?.sector ?? null,
        city: p.city,
        requirements: p.requirements,
        accepted_boosts: acc.map((id) => ({ id, title: cat.find((t) => t.id === id)?.title ?? '' })),
        matching_codes: boosts.filter((b) => acc.includes(b.boost_id)).map((b) => b.code),
        request_status: reqs.find((x) => x.position_id === p.id)?.status ?? null,
      };
    });
    res.json(withDemoJobs(jobs, comps));
  } catch (e) {
    fail(res, 'jobs')(e);
  }
});

// Quiz interattivo demo: si gioca subito, senza account né richiesta, e si può rigiocare.
// Solo per le posizioni dell'azienda demo interattiva: ogni chiamata crea un tentativo anonimo (24 h).
r.post('/jobs/:id/demo', async (req, res) => {
  try {
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'Posizione non trovata' });
    const db = supabase();
    const pos = must(await db.from('positions').select('id, companies!inner(name, status)').eq('id', req.params.id).maybeSingle());
    if (!pos || pos.companies.name !== interactiveCompany.name || pos.companies.status !== 'active') {
      return res.status(404).json({ error: 'Posizione non trovata' });
    }
    const token = randomBytes(24).toString('base64url');
    must(await db.from('attempts').insert({
      position_id: pos.id, email: '', token, expires_at: new Date(Date.now() + 24 * 3600_000).toISOString(),
    }).select('id'));
    res.status(201).json({ token });
  } catch (e) {
    fail(res, 'demo')(e);
  }
});

r.post('/jobs/:id/apply', requireAuth, async (req, res) => {
  try {
    const profile = must(await supabase().from('candidate_profiles').select('full_name').eq('id', req.user.id).maybeSingle());
    if (!profile) return res.status(403).json({error: 'Profilo candidato richiesto'});
    const name = profile.full_name;
    const email = req.user.email;
    if (!UUID.test(req.params.id)) return res.status(404).json({ error: 'Posizione non trovata' });
    const nm = typeof name === 'string' ? name.trim() : '';
    if (nm.length < 2 || nm.length > 80) return res.status(400).json({ error: 'Nome e cognome obbligatori (2-80 caratteri)' });
    const em = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (em.length > 200 || !EMAIL.test(em)) return res.status(400).json({ error: 'Email non valida' });
    const db = supabase();
    const pos = must(await db.from('positions').select('id, company_id').eq('id', req.params.id).maybeSingle());
    const co = pos && must(await db.from('companies').select('status').eq('id', pos.company_id).single());
    if (!pos || co.status !== 'active') return res.status(404).json({ error: 'Posizione non trovata' });
    // un tentativo per email e posizione. ponytail: il token non si restituisce (chi conosce l'email non ruba il test)
    const old = must(await db.from('attempts').select('id').eq('position_id', pos.id).eq('email', em).limit(1));
    if (old.length) return res.status(409).json({ error: 'Hai già un test per questa posizione' });
    const token = randomBytes(24).toString('base64url');
    must(await db.from('attempts').insert({
      candidate_id: req.user.id, position_id: pos.id, email: em, token, candidate_name: nm,
      expires_at: new Date(Date.now() + 72 * 3600_000).toISOString(),
    }).select('id'));
    res.status(201).json({ token });
  } catch (e) {
    fail(res, 'apply')(e);
  }
});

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
    const pos = must(await supabase().from('positions').select('*').eq('id', position_id).maybeSingle());
    const co = pos && must(await supabase().from('companies').select('status').eq('id', pos.company_id).single());
    if (!pos || co.status !== 'active') return res.status(404).json({ error: 'Posizione non trovata' });
    if (!(pos.accepted_boosts ?? []).includes(boost.boost_id)) {
      return res.status(403).json({ error: 'Questo boost non è accettato per la posizione' });
    }
    const { data, error } = await supabase().from('interview_requests').insert({
      position_id, cert_code, candidate_name: boost.candidate_name, email: email.trim().toLowerCase(), message: message?.trim() || null,
    }).select('id').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'Richiesta già inviata' });
    if (error) throw error;
    res.status(201).json((await requestsOf([pos])).find((x) => x.id === data.id));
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
