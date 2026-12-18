// Seed della DEMO: account, aziende, posizioni, classifica e inviti pronti da provare.
// Uso: npm run seed:demo (dopo npm run seed)  |  Docker: `docker compose --profile demo up` (servizio `seed`).
// Idempotente e "di reset": ogni avvio riporta i dati demo allo stato iniziale
// (aziende in revisione di nuovo in revisione, inviti dei candidati demo di nuovo da fare).
// Password di tutti gli account demo: DEMO_PASSWORD nel .env (vuota = account demo non creati).
import { squatQuestions } from '../src/config/squatQuestion.js';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { screenAteco } from '../src/config/ateco.js';
import { supabase } from '../src/lib/supabase.js';

dotenv.config({ path: resolve(process.cwd(), '../.env') });

const PW = process.env.DEMO_PASSWORD?.trim();
if (!PW || PW.length < 6) {
  console.log('[seed-demo] DEMO_PASSWORD assente o < 6 caratteri: account demo NON creati');
  process.exit(0);
}
const APP = (process.env.PUBLIC_APP_URL ?? 'http://localhost:5173').replace(/\/$/, '');
const db = supabase();
const must = ({ data, error }) => { if (error) throw error; return data; };

// --- Account ---
// Nomi chiaramente fittizi ("Demo …"): nessun riferimento ad attività reali.
const ADMIN = 'admin.clauders@example.com';
const COMPANIES = [
  // email, azienda, P.IVA, ATECO, piano. Lo stato lo decide screenAteco come nell'iscrizione vera;
  // approved = già approvata dall'admin (dal 17/12 ogni iscrizione non bloccata parte in revisione).
  { email: 'datore.greenfit@example.com', name: 'Demo Fit Palestre Srl', approved: true, vat: '04120350421', ateco: '93.13', plan: 'platform_pack' },
  { email: 'datore.solare@example.com', name: 'Demo Solare Srl', vat: '02871640423', ateco: '35.11', plan: 'platform' },
  { email: 'datore.vento@example.com', name: 'Demo Vento Srl', vat: '03345870428', ateco: '35.11', plan: 'standard' },
  { email: 'datore.fossile@example.com', name: 'Demo Carbone Estrazioni Spa', vat: '05519230421', ateco: '05.10', plan: 'platform' },
  { email: 'datore.gym@example.com', name: 'Demo Gym Ancona Srl', approved: true, vat: '04120350432', ateco: '93.13', plan: 'platform_pack' },
  { email: 'datore.hotel@example.com', name: 'Demo Hotel Senigallia Srl', approved: true, vat: '04120350443', ateco: '55.10', plan: 'platform_pack' },
];
let allUsers = null;
async function findUser(email) {
  if (!allUsers) {
    allUsers = [];
    for (let page = 1; ; page++) {
      const { users } = must(await db.auth.admin.listUsers({ page, perPage: 1000 }));
      allUsers.push(...users);
      if (users.length < 1000) break;
    }
  }
  return allUsers.find((u) => u.email === email);
}

async function ensureUser(email, admin = false) {
  const attrs = { password: PW, email_confirm: true, app_metadata: { role: admin ? 'admin' : null } };
  const u = await findUser(email);
  if (u) return must(await db.auth.admin.updateUserById(u.id, attrs)).user.id;
  return must(await db.auth.admin.createUser({ email, ...attrs })).user.id;
}

await ensureUser(ADMIN, true);
const ids = {};
for (const c of COMPANIES) {
  const id = await ensureUser(c.email);
  const screen = screenAteco(c.ateco);
  const { status, reason } = c.approved && screen.status === 'pending_review' ? { status: 'active' } : screen;
  must(await db.from('companies').upsert({
    id, name: c.name, vat: c.vat, ateco: c.ateco, plan: c.plan, status,
    reject_reason: status === 'rejected' ? reason : null,
  }));
  ids[c.email] = id;
  console.log(`[seed-demo] ${c.name}: ${status}`);
}
const greenfit = ids['datore.greenfit@example.com'];
const gym = ids['datore.gym@example.com'];
const hotel = ids['datore.hotel@example.com'];

// --- Pacchetti acquistati (copia del catalogo con source_id, come POST /catalog/:id/buy) ---
const catalogId = {}; // titolo → id del test di catalogo
async function ownCopy(company_id, title) {
  const t = must(await db.from('tests').select('*').is('company_id', null).eq('title', title).maybeSingle());
  if (!t) throw new Error(`Catalogo senza "${title}": lancia prima npm run seed`);
  catalogId[title] = t.id;
  const found = must(await db.from('tests').select('id').eq('company_id', company_id).eq('title', title).maybeSingle());
  if (found) {
    must(await db.from('tests').update({ source_id: t.id }).eq('id', found.id));
    return found.id;
  }
  const { title: tt, sector, duration_sec, pass_score, questions } = t;
  return must(await db.from('tests').insert({ company_id, source_id: t.id, title: tt, sector, duration_sec, pass_score, questions, price: null })
    .select('id').single()).id;
}

// extra = { accepted_boosts, requirements, city }: aggiornati a ogni giro (reset della demo)
async function ensurePosition(company_id, title, test_id, extra = {}) {
  const found = must(await db.from('positions').select('id').eq('company_id', company_id).eq('title', title).maybeSingle());
  if (found) {
    must(await db.from('positions').update(extra).eq('id', found.id));
    return found.id;
  }
  return must(await db.from('positions').insert({ company_id, title, test_id, ...extra }).select('id').single()).id;
}

// Prova rapida (2 min) per la demo dal vivo: test proprio di GreenFit, non è nel catalogo.
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
const DEMO_TEST = {
  title: 'Prova demo – Personal Trainer',
  sector: 'Fitness',
  duration_sec: 120,
  pass_score: 60,
  questions: [
    ...squatQuestions,
    {
      id: 'd1', type: 'video_mc', media: VIDEO, points: 10,
      prompt: 'Nel video c\'è un errore di esecuzione?',
      options: ['Ginocchia in valgo', 'Talloni sollevati', 'Schiena arrotondata', 'Nessun errore'],
      correct: 3,
    },
    {
      id: 'd2', type: 'video_spot', media: VIDEO, points: 10,
      prompt: 'Ferma il video quando il fiore si apre del tutto.',
      correct_sec: 3, tolerance: 1.5,
    },
    {
      id: 'd3', type: 'tf', points: 10,
      prompt: 'Durante lo squat le ginocchia devono restare allineate alle punte dei piedi.',
      correct: true,
    },
  ],
};
async function ownTest(company_id, t) {
  const found = must(await db.from('tests').select('id').eq('company_id', company_id).eq('title', t.title).maybeSingle());
  if (found) {
    must(await db.from('tests').update({ ...t, source_id: null, price: null }).eq('id', found.id));
    return found.id;
  }
  return must(await db.from('tests').insert({ ...t, company_id, price: null }).select('id').single()).id;
}

const PT = 'Personal Trainer – Tecnica degli esercizi';
const FV = 'Installatore fotovoltaico – Sicurezza e cablaggio';
const ptTest = await ownCopy(greenfit, PT);
const demoTest = await ownTest(greenfit, DEMO_TEST);
const ptGym = await ownCopy(gym, PT);
const ptHotel = await ownCopy(hotel, PT);
const fvHotel = await ownCopy(hotel, FV);
const posPT = await ensurePosition(greenfit, 'Personal trainer – sede di Jesi', ptTest,
  { accepted_boosts: [catalogId[PT]], requirements: 'Diploma ISEF o attestato PT, 1 anno di esperienza', city: 'Jesi' });
const posDemo = await ensurePosition(greenfit, 'Istruttore sala pesi – prova rapida', demoTest,
  { accepted_boosts: [catalogId[PT]], requirements: 'Conoscenza dei fondamentali di sala pesi', city: 'Jesi' });
await ensurePosition(gym, 'Istruttore fitness – Ancona', ptGym,
  { accepted_boosts: [catalogId[PT]], requirements: 'Disponibilità serale e weekend', city: 'Ancona' });
const posHotelPT = await ensurePosition(hotel, 'Animatore fitness – resort', ptHotel,
  { accepted_boosts: [catalogId[PT]], requirements: 'Esperienza con gruppi, inglese base', city: 'Senigallia' });
await ensurePosition(hotel, 'Tecnico impianto fotovoltaico – manutenzione', fvHotel,
  { accepted_boosts: [catalogId[FV]], requirements: 'Patentino sicurezza in quota', city: 'Senigallia' });

// --- Classifica già pronta (candidati che hanno consegnato) + inviti da fare ---
const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
const done = (email, candidate_name, score, minAgo, durMin, extra = {}) => ({
  position_id: posPT, email: '', token: `demo-done-${email.split('@')[0]}`, candidate_name, // link senza email, come dalla dashboard
  expires_at: ago(-60 * 24 * 30), started_at: ago(minAgo + durMin), deadline: ago(minAgo + durMin - 10),
  submitted_at: ago(minAgo), answers: {}, score, tab_switches: 0, energy_wh: durMin * 0.05, co2_g: 0, // 3 W per sessione (SESSION_POWER_W)
  cert_code: null, ...extra,
});
// ponytail: risposte vuote nei tentativi finti (la classifica mostra solo i totali) → generarle se servono statistiche per domanda
const fresh = (position_id, email, token) => ({
  position_id, email: '', token, candidate_name: null, expires_at: ago(-60 * 24 * 30),
  started_at: null, deadline: null, submitted_at: null, answers: {}, score: null,
  tab_switches: 0, energy_wh: null, co2_g: null, cert_code: null,
});
const ATTEMPTS = [
  done('anna.bianchi@example.com', 'Anna Bianchi', 92, 180, 7, { cert_code: 'CLD-2026-A7F3C1' }),
  done('luca.verdi@example.com', 'Luca Verdi', 75, 150, 9, { cert_code: 'CLD-2026-B19E42', tab_switches: 1 }),
  done('sara.neri@example.com', 'Sara Neri', 42, 95, 10, { tab_switches: 5, co2_g: 0.125 }), // servita in FAILOVER: 0,5 Wh × 250 g/kWh
  fresh(posPT, 'giulia.conti@example.com', 'demo-attesa-giulia'), // invitata, non ha ancora iniziato
  fresh(posPT, 'marco.rossi@example.com', 'demo-marco-rossi'), // candidato demo: test completo (10 min)
  fresh(posDemo, 'prova.demo@example.com', 'demo-prova'), // candidato demo: prova rapida (2 min)
];
must(await db.from('attempts').upsert(ATTEMPTS, { onConflict: 'token' }));

// --- Messaggi e richiesta di colloquio demo (rigenerati a ogni giro) ---
const CODES = ['CLD-2026-A7F3C1', 'CLD-2026-B19E42'];
const msg = (cert_code, company_name, body, minAgo, from_company = true) => ({ cert_code, company_name, body, from_company, sent_at: ago(minAgo) });
must(await db.from('messages').delete().in('cert_code', CODES));
must(await db.from('messages').insert([
  msg('CLD-2026-A7F3C1', 'Demo Gym Ancona Srl', 'Ciao Anna, ha esperienza come istruttore in sala?', 300),
  msg('CLD-2026-A7F3C1', 'Demo Gym Ancona Srl', 'Sì, due anni in una palestra di Jesi.', 280, false),
  msg('CLD-2026-A7F3C1', 'Demo Gym Ancona Srl', 'Perfetto. Possiamo sentirci per un colloquio questa settimana?', 260),
  msg('CLD-2026-B19E42', 'Demo Hotel Senigallia Srl', 'Buongiorno Luca, il suo certificato ci interessa per il resort.', 200),
  msg('CLD-2026-B19E42', 'Demo Hotel Senigallia Srl', 'È disponibile da giugno?', 190),
  msg('CLD-2026-B19E42', 'Demo Gym Ancona Srl', 'Possiamo sentirci per un colloquio?', 120),
]));
must(await db.from('interview_requests').delete().in('cert_code', CODES));
must(await db.from('interview_requests').insert({
  position_id: posHotelPT, cert_code: 'CLD-2026-B19E42', candidate_name: 'Luca Verdi', email: 'luca.verdi@example.com',
  message: 'Sono interessato alla posizione, disponibile da giugno.', status: 'pending',
}));

console.log(`[seed-demo] pronto. Password di tutti gli account: DEMO_PASSWORD del .env
  Home               ${APP}/
  Admin CLAUDERS     ${APP}/login  →  ${ADMIN}
  Azienda Demo Fit   ${APP}/login  →  datore.greenfit@example.com
  Candidato (10 min) ${APP}/t/demo-marco-rossi
  Candidato (2 min)  ${APP}/t/demo-prova
  Certificato        ${APP}/cert/CLD-2026-A7F3C1`);
