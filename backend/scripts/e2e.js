// Test end-to-end del flusso demo (checklist 1.3 e 1.4) contro backend e Supabase veri.
// Uso: docker compose exec backend npm run e2e [-- --runs 3] [-- --energia]
//   --runs N    ripete il flusso N volte (default 1)
//   --energia   aspetta il passaggio ECO → FAILOVER della nuvola (~60 s per giro)
// Crea utenti e aziende temporanei `e2e-flow-*@example.com` e li cancella sempre alla fine.
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { supabase } from '../src/lib/supabase.js';

dotenv.config({ path: resolve(process.cwd(), '../.env') });

const args = process.argv.slice(2);
const RUNS = Number(args[args.indexOf('--runs') + 1]) || 1;
const ENERGY_FULL = args.includes('--energia');
const BASE = process.env.E2E_API ?? `http://localhost:${process.env.PORT || 3001}`;
const { SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = process.env;
const svc = supabase();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fail = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? 'OK  ' : 'FAIL'} ${msg}`); if (!cond) fail++; };
const vat = () => String(Math.floor(1e10 + Math.random() * 9e10));
const SOLUTION_KEYS = /"(correct|correct_sec|tolerance)"\s*:/;

async function api(token, method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* non JSON */ }
  return { status: res.status, data, text };
}

// Risposta corretta per ogni tipo, dalla copia con le soluzioni (vista dal datore).
const rightAnswer = (q) => (q.type === 'video_spot' ? q.correct_sec : q.correct);

async function run(n) {
  const tag = `e2e-flow-${Date.now()}-${n}`;
  const users = [];
  let energyTok = null; // POST /energy/cloud richiede login
  const user = async (name, user_metadata = {}) => {
    const email = `${tag}-${name}@example.com`, password = `Pw-${tag}!`;
    const { data, error } = await svc.auth.admin.createUser({ email, password, email_confirm: true, user_metadata });
    if (error) throw error;
    users.push(data.user.id);
    const anon = createClient(SUPABASE_URL, VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data: s, error: e2 } = await anon.auth.signInWithPassword({ email, password });
    if (e2) throw e2;
    // client "da browser" con il JWT dell'utente: serve a provare la RLS
    const rls = createClient(SUPABASE_URL, VITE_SUPABASE_ANON_KEY, {
      auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${s.session.access_token}` } },
    });
    return { id: data.user.id, token: s.session.access_token, rls };
  };

  console.log(`\n== Giro ${n} ==`);
  try {
    // 1. Iscrizione: una accettata, una inquinante rifiutata
    const a = await user('fit'), b = await user('fossile'), c = await user('altra');
    energyTok = a.token;
    let r = await api(a.token, 'POST', '/companies', { name: `${tag} Fit`, vat: vat(), ateco: '93.13', plan: 'platform_pack' });
    ok(r.status === 201 && r.data.status === 'pending_review', `1. azienda green iscritta, in revisione (${r.status} ${r.data?.status})`);
    r = await api(a.token, 'POST', '/positions', { title: 'x', test_id: 'x' });
    ok(r.status === 403, `   in revisione non usa i servizi → 403 (${r.status})`);
    r = await api(b.token, 'POST', '/companies', { name: `${tag} Fossile`, vat: vat(), ateco: '05.10', plan: 'platform' });
    ok(r.status === 403 && r.data.reject_reason, `1. azienda inquinante rifiutata: "${r.data?.reject_reason}"`);
    r = await api(c.token, 'POST', '/companies', { name: `${tag} Altra`, vat: vat(), ateco: '93.13', plan: 'standard' });
    ok(r.status === 201, `   seconda azienda per la prova RLS (${r.status})`);
    // approvazione dell'admin (come PATCH /admin/companies/:id)
    const { error: eAppr } = await svc.from('companies').update({ status: 'active' }).in('id', [a.id, c.id]);
    ok(!eAppr, '1. aziende approvate dall\'admin');

    // 2. Posizione con il pacchetto PT
    r = await api(a.token, 'GET', '/tests');
    const catalog = r.data.filter((t) => t.company_id === null);
    const pt = catalog.find((t) => t.title.startsWith('Personal Trainer'));
    ok(pt && !SOLUTION_KEYS.test(JSON.stringify(catalog)), '2. catalogo senza soluzioni (D19)');
    r = await api(a.token, 'POST', '/positions', { title: `${tag} PT`, test_id: pt.id });
    ok(r.status === 400, `2. posizione col test di catalogo non acquistato → 400 (${r.status})`);
    r = await api(a.token, 'POST', `/catalog/${pt.id}/buy`);
    ok(r.status === 201 && r.data.company_id === a.id, `2. pacchetto PT acquistato (${r.status})`);
    const copy = r.data;
    r = await api(a.token, 'POST', '/positions', { title: `${tag} PT`, test_id: copy.id, accepted_boosts: [pt.id], city: 'Jesi' });
    ok(r.status === 201, `2. posizione creata (${r.status})`);
    const pos = r.data.id;

    // 2b. Boost personalizzato: video caricato + test proprio con domande, accettato in una posizione
    const up = async (tok, type, bytes) => {
      const res = await fetch(`${BASE}/media`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': type }, body: bytes });
      return { status: res.status, data: await res.json().catch(() => null) };
    };
    r = await up(a.token, 'video/webm', Buffer.from('e2e-video'));
    ok(r.status === 201 && r.data.path.startsWith(`${a.id}/`) && r.data.url, `2b. video caricato (${r.status})`);
    const video = r.data?.path;
    r = await up(a.token, 'application/pdf', Buffer.from('x'));
    ok(r.status === 415, `2b. formato non ammesso → 415 (${r.status})`);
    r = await up(a.token, 'image/svg+xml', Buffer.from('<svg/>'));
    ok(r.status === 415, `2b. SVG rifiutato (script) → 415 (${r.status})`);
    r = await up(c.token, 'video/webm', Buffer.from('x'));
    ok(r.status === 403, `2b. piano standard non carica video → 403 (${r.status})`);
    r = await up(c.token, 'image/png', Buffer.alloc(5 * 1024 * 1024 + 1));
    ok(r.status === 413, `2b. immagine oltre 5 MB → 413 (${r.status})`);
    r = await up(c.token, 'image/png', Buffer.from('e2e-immagine'));
    ok(r.status === 201 && r.data.path.startsWith(`${c.id}/`) && r.data.path.endsWith('.png'), `2b. piano standard carica immagini (${r.status})`);
    const image = r.data?.path;
    const imgTest = {
      title: `${tag} Immagini`, sector: 'Informatica', duration_sec: 300, pass_score: 60,
      questions: [
        { type: 'image_mc', prompt: 'Riga con l\'errore?', points: 5, media: image, options: ['1', '2'], correct: 1 },
        { type: 'image_tf', prompt: 'Codice corretto?', points: 5, media: image, correct: false },
      ],
    };
    r = await api(c.token, 'POST', '/tests', { ...imgTest, questions: [{ ...imgTest.questions[1], media: undefined }] });
    ok(r.status === 400 && /immagine mancante/.test(r.data?.error), `2b. domanda immagine senza immagine → 400 (${r.data?.error})`);
    r = await api(c.token, 'POST', '/tests', { ...imgTest, questions: [{ ...imgTest.questions[0], media: video }] });
    ok(r.status === 400, `2b. media di un'altra azienda → 400 (${r.status})`);
    r = await api(c.token, 'POST', '/tests', imgTest);
    ok(r.status === 201 && r.data.questions.length === 2, `2b. piano standard crea test con image_mc e image_tf (${r.status})`);
    r = await api(c.token, 'GET', '/tests');
    const codeCat = r.data?.find((t) => t.company_id === null && t.title.startsWith('Sviluppatore web – Trova'));
    ok(codeCat && codeCat.questions.every((q) => q.type.startsWith('image') && q.media.startsWith('catalog/')), '2b. pacchetto informatica (seed:code) nel catalogo, tutto a immagini');
    r = await api(c.token, 'GET', `/media/url?path=${encodeURIComponent(codeCat?.questions[0].media ?? '')}`);
    ok(r.status === 200 && r.data.url, `2b. anteprima immagine di catalogo (${r.status})`);
    r = await api(a.token, 'GET', `/media/url?path=${encodeURIComponent(video)}`);
    ok(r.status === 200 && r.data.url, `2b. anteprima del proprio video (${r.status})`);
    r = await api(c.token, 'GET', `/media/url?path=${encodeURIComponent(video)}`);
    ok(r.status === 404, `2b. anteprima del video di un'altra azienda → 404 (${r.status})`);
    const custom = {
      title: `${tag} Boost personalizzato`, sector: 'Fitness', duration_sec: 300, pass_score: 60,
      questions: [
        { type: 'mc', prompt: 'Quante serie?', points: 5, options: ['1', '3'], correct: 1 },
        { type: 'tf', prompt: 'Il riscaldamento serve?', points: 5, correct: true },
        { type: 'video_spot', prompt: 'Ferma sull\'errore', points: 10, media: video, correct_sec: 2, tolerance: 1.5 },
      ],
    };
    r = await api(a.token, 'POST', '/tests', { ...custom, questions: [{ ...custom.questions[2], media: `${c.id}/rubato.webm` }] });
    ok(r.status === 400, `2b. video di un'altra azienda nel test → 400 (${r.status})`);
    r = await api(a.token, 'POST', '/tests', custom);
    ok(r.status === 201 && r.data.questions.length === 3 && r.data.questions.every((q) => q.id), `2b. test personalizzato creato (${r.status})`);
    const ownTest = r.data;
    r = await api(a.token, 'POST', '/positions', { title: `${tag} Custom`, test_id: ownTest.id, accepted_boosts: [ownTest.id, pt.id] });
    ok(r.status === 201, `2b. posizione col test personalizzato, accettato anche come boost (${r.status})`);
    r = await api(c.token, 'POST', '/positions', { title: 'x', test_id: ownTest.id, accepted_boosts: [ownTest.id] });
    ok(r.status === 404 || r.status === 400, `2b. boost personalizzato di un'altra azienda rifiutato (${r.status})`);

    // 2c. Modifica ed eliminazione dei test propri
    r = await api(a.token, 'PATCH', `/tests/${ownTest.id}`, { ...custom, title: `${tag} Boost modificato` });
    ok(r.status === 200 && r.data.title.endsWith('modificato'), `2c. test modificato (${r.status})`);
    r = await api(c.token, 'PATCH', `/tests/${ownTest.id}`, custom);
    ok(r.status === 404, `2c. modifica del test di un'altra azienda → 404 (${r.status})`);
    r = await api(a.token, 'DELETE', `/tests/${ownTest.id}`);
    ok(r.status === 409, `2c. test usato da una posizione non si elimina → 409 (${r.status})`);
    r = await up(a.token, 'video/webm', Buffer.from('da-cancellare'));
    const tmpVideo = r.data?.path;
    r = await api(a.token, 'POST', '/tests', { ...custom, title: `${tag} Da eliminare`, questions: [{ ...custom.questions[2], media: tmpVideo }] });
    const tmpTest = r.data;
    r = await api(a.token, 'DELETE', `/tests/${tmpTest?.id}`);
    const left = (await svc.storage.from('media').list(a.id)).data?.map((f) => `${a.id}/${f.name}`) ?? [];
    ok(r.status === 200 && !left.includes(tmpVideo) && left.includes(video), `2c. test eliminato, il suo video cancellato, gli altri restano (${r.status})`);

    // 3. Link d'invito e quiz video a tempo
    r = await api(a.token, 'POST', `/positions/${pos}/invites`, { count: 0 });
    ok(r.status === 400, `3. 0 link → 400 (${r.status})`);
    r = await api(a.token, 'POST', `/positions/${pos}/invites`, { count: 4 });
    ok(r.status === 201 && r.data.length === 4 && r.data.every((x) => x.email === ''), `3. 4 link d'invito senza email (${r.status})`);
    const [bravo, lento, ospite, condiviso] = r.data.map((x) => x.link.split('/t/')[1]);
    const tok = { bravo, lento, ospite, condiviso };

    r = await api(null, 'GET', `/attempts/${tok.bravo}`);
    ok(r.status === 200 && !SOLUTION_KEYS.test(r.text), '3. nessuna soluzione nella risposta al candidato (1.3)');
    ok(r.data.questions.some((q) => q.type === 'video_spot'), '3. il test contiene "ferma il video sull\'errore"');
    r = await api(null, 'PATCH', `/attempts/${tok.bravo}/answers`, { question_id: copy.questions[0].id, answer: { v: 0, ms: 1 } });
    ok(r.status === 409, `3. risposta prima dello start → 409 (${r.status})`);
    const candidate = await user('bravo', {account_type:'candidate', full_name:'Bravo Candidato'});
    r = await api(candidate.token, 'POST', `/attempts/${tok.bravo}/start`, { name: 'Bravo Candidato', link: true });
    ok(r.status === 200 && r.data.deadline, `3. start: deadline decisa dal server (${r.status})`);
    let saved = 0;
    for (const q of copy.questions) {
      r = await api(null, 'PATCH', `/attempts/${tok.bravo}/answers`, { question_id: q.id, answer: { v: rightAnswer(q), ms: 1500 } });
      if (r.status === 200) saved++;
    }
    ok(saved === copy.questions.length, `3. ${saved}/${copy.questions.length} risposte salvate (video_spot compreso)`);
    await api(null, 'POST', `/attempts/${tok.bravo}/tab-switch`);
    r = await api(null, 'POST', `/attempts/${tok.bravo}/submit`);
    ok(r.status === 200 && r.data.passed === true && r.data.cert_code && r.data.score === undefined,
      `3. consegna: superato, certificato ${r.data?.cert_code}, punteggio non esposto`);
    const cert = r.data.cert_code;
    r = await api(null, 'PATCH', `/attempts/${tok.bravo}/answers`, { question_id: copy.questions[0].id, answer: { v: 0, ms: 1 } });
    ok(r.status === 409, `3. risposta dopo la consegna → 409 (${r.status})`);
    r = await api(null, 'GET', `/certificates/${cert}`);
    ok(r.status === 200 && r.data.candidate_name === 'Bravo Candidato' && !r.text.includes('@'), `3. certificato pubblico, senza email (${r.status})`);

    // Il codice pubblico non consente di leggere il profilo.
    r = await api(null, 'GET', `/boosts?codes=${cert}`);
    ok(r.status === 401, '3. Boost privati');
    r = await api(candidate.token, 'GET', '/boosts');
    ok(r.status === 200 && r.data.length === 1 && r.data[0].boost_id === pt.id, `3. boost dal certificato (${r.status})`);
    r = await api(candidate.token, 'GET', '/jobs');
    const job = r.data?.find((j) => j.id === pos);
    ok(r.status === 200 && job?.matching_codes.includes(cert) && !/company_id|test_id|token/.test(r.text), '3. /jobs: posizione con boost corrispondente, senza campi interni');

    const { data: linked } = await svc.from('attempts').select('candidate_id, candidate_name').eq('token', tok.bravo).single();
    ok(linked.candidate_id === candidate.id, '3. start con link: true collega il profilo');

    // Dispositivo condiviso: sessione di Bravo aperta, ma senza link il tentativo resta anonimo col nome digitato
    r = await api(candidate.token, 'POST', `/attempts/${tok.condiviso}/start`, { name: 'Carla Ospite' });
    const { data: shared } = await svc.from('attempts').select('candidate_id, candidate_name').eq('token', tok.condiviso).single();
    ok(r.status === 200 && shared.candidate_id === null && shared.candidate_name === 'Carla Ospite', `3. senza link: niente profilo, nome digitato (${shared.candidate_name})`);

    // Token non valido/revocato: endpoint pubblici funzionano come ospite
    r = await api('token-non-valido', 'GET', '/jobs');
    ok(r.status === 200, `3. /jobs con token non valido → ospite (${r.status})`);

    // Invito anonimo superato da sloggato, poi collegato al profilo col token (claim)
    r = await api('token-non-valido', 'POST', `/attempts/${tok.ospite}/start`, { name: 'Ospite Candidato', link: true });
    ok(r.status === 200, `3. start con token non valido → ospite (${r.status})`);
    r = await api(candidate.token, 'POST', `/attempts/${tok.ospite}/claim`);
    ok(r.status === 409, `3. claim prima della consegna → 409 (${r.status})`);
    for (const q of copy.questions) await api(null, 'PATCH', `/attempts/${tok.ospite}/answers`, { question_id: q.id, answer: { v: rightAnswer(q), ms: 1200 } });
    r = await api(null, 'POST', `/attempts/${tok.ospite}/submit`);
    ok(r.data?.passed === true, '3. ospite supera il test');
    r = await api(null, 'POST', `/attempts/${tok.ospite}/claim`);
    ok(r.status === 401, `3. claim senza login → 401 (${r.status})`);
    const ospite2 = await user('ospite', {account_type:'candidate', full_name:'Ospite Candidato'});
    r = await api(ospite2.token, 'POST', `/attempts/${tok.ospite}/claim`);
    ok(r.status === 200, `3. claim col token → collegato (${r.status})`);
    r = await api(ospite2.token, 'POST', `/attempts/${tok.ospite}/claim`);
    ok(r.status === 200, `3. claim ripetuto → idempotente (${r.status})`);
    r = await api(candidate.token, 'POST', `/attempts/${tok.ospite}/claim`);
    ok(r.status === 409, `3. claim di un tentativo già di un altro → 409 (${r.status})`);
    r = await api(ospite2.token, 'GET', '/boosts');
    ok(r.status === 200 && r.data.length === 1, `3. Boost recuperato nel profilo (${r.data?.length})`);
    r = await api(candidate.token, 'POST', '/candidates/claim');
    ok(r.status === 200 && r.data.claimed === 0, `3. /candidates/claim senza login OTP recente → 0 (${r.status})`);
    r = await api(null, 'POST', '/candidates/claim');
    ok(r.status === 401, `3. /candidates/claim senza login → 401 (${r.status})`);

    // Deadline: risposta dopo la scadenza rifiutata, test chiuso da solo
    r = await api(null, 'POST', `/attempts/${tok.lento}/start`, { name: 'Lento Candidato' });
    await api(null, 'PATCH', `/attempts/${tok.lento}/answers`, { question_id: copy.questions[3].id, answer: { v: rightAnswer(copy.questions[3]), ms: 900 } });
    const { error: eUpd } = await svc.from('attempts').update({ deadline: new Date(Date.now() - 1000).toISOString() }).eq('token', tok.lento);
    if (eUpd) throw eUpd;
    r = await api(null, 'PATCH', `/attempts/${tok.lento}/answers`, { question_id: copy.questions[4].id, answer: { v: 1, ms: 900 } });
    ok(r.status === 409, `1.3 risposta dopo la deadline → 409 (${r.status})`);
    r = await api(null, 'GET', `/attempts/${tok.lento}`);
    ok(r.status === 200 && r.data.submitted_at && r.data.passed === false, '1.3 test scaduto chiuso da solo, non superato');

    // 4. Classifica e CO₂
    r = await api(a.token, 'GET', `/positions/${pos}/results`);
    // per nome: anche Ospite fa 100% e Carla non consegna
    const byName = (n) => r.data?.find((x) => x.candidate_name === n);
    const first = byName('Bravo Candidato'), second = byName('Lento Candidato');
    ok(r.data?.[0]?.score === 100 && r.data.length === 4, `4. classifica: in testa 100%, 4 righe (${r.data?.length})`);
    ok(r.status === 200 && first?.candidate_name === 'Bravo Candidato' && first.score === 100 && first.cert_code === cert,
      `4. classifica: primo Bravo 100% con certificato (${first?.score})`);
    ok(second?.candidate_name === 'Lento Candidato' && second.score < 60, `4. secondo Lento ${second?.score}%`);
    ok(typeof first?.co2_g === 'number' && first.tab_switches === 1, `4. CO₂ ${first?.co2_g} g e cambi scheda ${first?.tab_switches}`);

    r = await api(a.token, 'PATCH', `/tests/${copy.id}`, { title: copy.title, sector: copy.sector, duration_sec: copy.duration_sec, pass_score: copy.pass_score, questions: copy.questions });
    ok(r.status === 409, `2c. test già svolto da candidati non si modifica → 409 (${r.status})`);

    // RLS: l'azienda C, col proprio JWT direttamente su Supabase, vede solo i propri dati
    const own = await c.rls.from('companies').select('id');
    ok(!own.error && own.data.length === 1 && own.data[0].id === c.id, `1.3 RLS companies: solo la propria (${own.data?.length})`);
    const ps = await c.rls.from('positions').select('id');
    ok(!ps.error && ps.data.length === 0, `1.3 RLS positions: nessuna posizione altrui (${ps.data?.length})`);
    const at = await c.rls.from('attempts').select('id');
    ok(!at.error && at.data.length === 0, `1.3 RLS attempts: nessun tentativo altrui (${at.data?.length})`);
    const ts = await c.rls.from('tests').select('id, company_id');
    ok(!ts.error && ts.data.every((t) => t.company_id === null || t.company_id === c.id), '1.3 RLS tests: solo catalogo e propri');
    const ins = await c.rls.from('positions').insert({ company_id: a.id, test_id: copy.id, title: 'intrusa' });
    ok(!!ins.error, '1.3 RLS: scrittura diretta su Supabase rifiutata');
    r = await api(c.token, 'GET', `/positions/${pos}/results`);
    ok(r.status === 404, `1.3 API: classifica di un'altra azienda → 404 (${r.status})`);
    r = await api(c.token, 'POST', `/catalog/${pt.id}/buy`);
    ok(r.status === 403, `   piano standard non compra dal catalogo → 403 (${r.status})`);
    r = await api(c.token, 'POST', '/companies/me/upgrade');
    ok(r.status === 200 && r.data.plan === 'platform_pack', `   passaggio a Platform + Pack (${r.status} ${r.data?.plan})`);
    r = await api(c.token, 'POST', '/companies/me/upgrade');
    ok(r.status === 409, `   secondo passaggio → 409 (${r.status})`);
    r = await api(c.token, 'POST', `/catalog/${pt.id}/buy`);
    ok(r.status === 201, `   dopo il passaggio compra dal catalogo → 201 (${r.status})`);

    // 5. Energia: nuvola → ECO (→ FAILOVER con --energia)
    r = await api(null, 'POST', '/energy/cloud', { on: true });
    ok(r.status === 401, `5. nuvola senza login → 401 (${r.status})`);
    r = await api(a.token, 'POST', '/energy/cloud', { on: true });
    ok(r.status === 200 && r.data.mode === 'ECO', `5. nuvola on → ${r.data?.mode}`);
    if (ENERGY_FULL) {
      let mode = r.data.mode;
      for (let i = 0; i < 16 && mode !== 'FAILOVER'; i++) { await sleep(5000); mode = (await api(null, 'GET', '/energy')).data?.mode; }
      ok(mode === 'FAILOVER', `5. batteria scarica → ${mode}`);
    }
    r = await api(a.token, 'POST', '/energy/cloud', { on: false });
    ok(r.status === 200 && r.data.mode !== 'FAILOVER' && r.data.mode !== 'ECO', `5. nuvola off → ${r.data?.mode}`);
  } catch (e) {
    fail++;
    console.error('  ERRORE', e);
  } finally {
    if (energyTok) await api(energyTok, 'POST', '/energy/cloud', { on: false }).catch(() => {}); // la demo resta al sole
    if (users.length) {
      for (const id of users) { // video caricati nel bucket
        const { data: files } = await svc.storage.from('media').list(id);
        if (files?.length) await svc.storage.from('media').remove(files.map((f) => `${id}/${f.name}`));
      }
      const { error: e1 } = await svc.from('positions').delete().in('company_id', users); // positions → tests senza cascade
      const { error: e2 } = await svc.from('companies').delete().in('id', users); // tests a cascata
      if (e1 || e2) console.error('  pulizia', e1 ?? e2);
    }
    for (const id of users) {
      const { error } = await svc.auth.admin.deleteUser(id);
      if (error) console.error('  pulizia utente', id, error);
    }
    console.log(`  pulizia: ${users.length} utenti temporanei cancellati`);
  }
}

for (let i = 1; i <= RUNS; i++) await run(i);
console.log(fail ? `\n${fail} FALLITI` : `\nTUTTO OK (${RUNS} giri)`);
process.exit(fail ? 1 : 0);
