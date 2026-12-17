// Seed della DEMO: account, aziende, posizioni, classifica e inviti pronti da provare.
// Uso: npm run seed:demo (dopo npm run seed)  |  Docker: parte da solo col servizio `seed` di docker-compose.
// Idempotente e "di reset": ogni avvio riporta i dati demo allo stato iniziale
// (aziende in revisione di nuovo in revisione, inviti dei candidati demo di nuovo da fare).
// Password di tutti gli account demo: DEMO_PASSWORD nel .env (vuota = account demo non creati).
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
const ADMIN = 'admin.clauders@example.com';
const COMPANIES = [
  // email, azienda, P.IVA, ATECO, piano. Lo stato lo decide screenAteco come nell'iscrizione vera.
  { email: 'datore.greenfit@example.com', name: 'GreenFit Palestre Srl', vat: '04120350421', ateco: '93.13', plan: 'platform_pack' },
  { email: 'datore.solare@example.com', name: 'Solare Adriatico Srl', vat: '02871640423', ateco: '35.11', plan: 'platform' },
  { email: 'datore.vento@example.com', name: 'Vento Appennino Energia Srl', vat: '03345870428', ateco: '35.11', plan: 'standard' },
  { email: 'datore.fossile@example.com', name: 'Carbonfossile Estrazioni Spa', vat: '05519230421', ateco: '05.10', plan: 'platform' },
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
  const { status, reason } = screenAteco(c.ateco);
  must(await db.from('companies').upsert({
    id, name: c.name, vat: c.vat, ateco: c.ateco, plan: c.plan, status,
    reject_reason: status === 'rejected' ? reason : null,
  }));
  ids[c.email] = id;
  console.log(`[seed-demo] ${c.name}: ${status}`);
}
const greenfit = ids['datore.greenfit@example.com'];

// --- GreenFit: pacchetti acquistati (copia del catalogo, come POST /catalog/:id/buy) ---
async function ownCopy(title) {
  const found = must(await db.from('tests').select('id').eq('company_id', greenfit).eq('title', title).maybeSingle());
  if (found) return found.id;
  const t = must(await db.from('tests').select('*').is('company_id', null).eq('title', title).maybeSingle());
  if (!t) throw new Error(`Catalogo senza "${title}": lancia prima npm run seed`);
  const { title: tt, sector, duration_sec, pass_score, questions } = t;
  return must(await db.from('tests').insert({ company_id: greenfit, title: tt, sector, duration_sec, pass_score, questions, price: null })
    .select('id').single()).id;
}

async function ensurePosition(title, test_id) {
  const found = must(await db.from('positions').select('id').eq('company_id', greenfit).eq('title', title).maybeSingle());
  if (found) return found.id;
  return must(await db.from('positions').insert({ company_id: greenfit, title, test_id }).select('id').single()).id;
}

const ptTest = await ownCopy('Personal Trainer – Tecnica degli esercizi');
const demoTest = await ownCopy('Prova demo – Personal Trainer');
const posPT = await ensurePosition('Personal trainer – sede di Jesi', ptTest);
const posDemo = await ensurePosition('Istruttore sala pesi – prova rapida', demoTest);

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

console.log(`[seed-demo] pronto. Password di tutti gli account: DEMO_PASSWORD del .env
  Home               ${APP}/
  Admin CLAUDERS     ${APP}/login  →  ${ADMIN}
  Azienda GreenFit   ${APP}/login  →  datore.greenfit@example.com
  Candidato (10 min) ${APP}/t/demo-marco-rossi
  Candidato (2 min)  ${APP}/t/demo-prova
  Certificato        ${APP}/cert/CLD-2026-A7F3C1`);
