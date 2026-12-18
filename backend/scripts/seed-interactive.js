import { demoPassword } from './demo-accounts.js';
// Quiz interattivo (design Figma "Quiz" – Bartending Base): azienda demo Voro House con un test a scene.
// Il candidato esplora il bar, tocca la tazza e risponde. Idempotente. Uso: npm run seed:interactive
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { supabase } from '../src/lib/supabase.js';
import { interactiveCompany as C } from '../src/config/demoCompanies.js';
import { validateTest } from '../src/lib/validateTest.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
const db = supabase();
const must = ({ data, error }) => { if (error) throw error; return data; };

// scena e oggetti (esportati da Figma, un livello trasparente per oggetto) nel bucket privato:
// al candidato arrivano come signed URL
const up = async (f) => {
  const path = `catalog/bar/${f}.png`;
  must(await db.storage.from('media').upload(path, readFileSync(new URL(`./assets/bar/${f}.png`, import.meta.url)), { contentType: 'image/png', upsert: true }));
  return path;
};
const media = await up('scena');
const obj = async (name, hotspot) => ({ type: 'scene', media, layer: await up(`ogg-${name}`), hotspot });

const test = {
  title: 'Bartending Base', sector: 'Ristorazione', duration_sec: 600, pass_score: 60,
  questions: [
    { id: 'bar-tazza', ...(await obj('tazza', { x: 43.8, y: 66.9, w: 20.3, h: 14 })), points: 10, title: 'Preparazione del cappuccino perfetto',
      prompt: "Come prepareresti un cappuccino perfetto, partendo dalla macinatura del caffè e dall'estrazione dell'espresso, fino alla corretta montatura del latte, curando la consistenza della schiuma, la presentazione finale e il rispetto dei tempi di servizio?" },
    { id: 'bar-bicchiere', ...(await obj('bicchiere', { x: 5.4, y: 37.7, w: 12.4, h: 10.8 })), points: 10, title: 'Il latte macchiato',
      prompt: 'Come si ottengono gli strati del latte macchiato nel bicchiere?',
      options: ["Prima l'espresso, poi il latte freddo", "Prima il latte montato, poi l'espresso versato piano al centro", 'Latte e caffè mescolati insieme', 'Prima la schiuma, poi il latte, poi il caffè'], correct: 1 },
    { id: 'bar-tovaglioli', ...(await obj('tovaglioli', { x: 45.8, y: 37.4, w: 13, h: 7.2 })), points: 10, title: 'Il portatovaglioli',
      prompt: 'Quando va controllato e pulito il portatovaglioli sul banco o sui tavoli?',
      options: ['Solo quando i tovaglioli finiscono', 'A ogni cambio cliente e durante le pulizie di turno', 'Una volta a settimana', 'Mai, è usa e getta'], correct: 1 },
    { id: 'bar-cornetto', ...(await obj('cornetto', { x: 77.1, y: 63.1, w: 18.4, h: 7.8 })), points: 10, title: 'Il cornetto senza glutine',
      prompt: 'Un cliente celiaco chiede un cornetto senza glutine confezionato. Cosa fai?',
      options: ['Lo prendo con la stessa pinza degli altri cornetti', 'Lo servo nella sua confezione, con mani pulite e piattino dedicato', 'Lo scaldo nel forno insieme agli altri', 'Lo tolgo dalla confezione e lo metto in vetrina'], correct: 1 },
    { id: 'bar-3', type: 'mc', points: 10, prompt: 'Quanto caffè macinato serve per un espresso singolo?',
      options: ['3-4 g', '7-9 g', '14-16 g', '20 g'], correct: 1 },
    { id: 'bar-4', type: 'tf', points: 5, prompt: "L'estrazione di un espresso dura circa 25 secondi.", correct: true },
    { id: 'bar-5', type: 'tf', points: 5, prompt: 'Il latte già montato si può rimontare più volte senza perdere qualità.', correct: false },
  ],
};
const invalid = validateTest(test);
if (invalid) throw Error(invalid);

// account e azienda demo (stesso schema di seed-companies.js)
const email = `clauders-demo-${C.vat}@example.invalid`;
let user = null;
for (let page = 1; !user; page++) {
  const batch = must(await db.auth.admin.listUsers({ page, perPage: 500 })).users;
  user = batch.find((u) => u.email === email) ?? null;
  if (batch.length < 500) break;
}
if (user && user.app_metadata?.demoVat !== C.vat) throw Error('Account estraneo al seed');
if (user) must(await db.auth.admin.updateUserById(user.id, { password: demoPassword() }));
else user = must(await db.auth.admin.createUser({
  email, password: demoPassword(), email_confirm: true, app_metadata: { demoVat: C.vat },
})).user;
const company_id = user.id;
const existing = must(await db.from('companies').select('id').eq('vat', C.vat).maybeSingle());
if (existing && existing.id !== company_id) throw Error('Conflitto P.IVA ' + C.vat);
if (!existing) must(await db.from('companies').insert({ id: company_id, name: C.name, vat: C.vat, ateco: C.ateco, status: 'active', plan: 'platform_pack' }));

let own = must(await db.from('tests').select('id').eq('company_id', company_id).eq('title', test.title).maybeSingle());
if (own) must(await db.from('tests').update(test).eq('id', own.id));
else own = must(await db.from('tests').insert({ ...test, company_id }).select('id').single());
const pos = must(await db.from('positions').select('id').eq('company_id', company_id).eq('title', C.title).maybeSingle());
if (!pos) must(await db.from('positions').insert({
  company_id, title: C.title, city: C.city, requirements: C.requirements, test_id: own.id, accepted_boosts: [own.id],
}));
console.log(C.name, '→', C.title);
