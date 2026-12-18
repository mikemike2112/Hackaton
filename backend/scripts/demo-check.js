// Controlli pubblici. Non avvia test, non invia candidature e non esegue il seed.
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { openings } from '../src/config/openings.js';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
const base = (process.argv[2] || 'http://localhost:5173').replace(/\/+$/, '');
async function get(path) {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw Error(path + ' HTTP ' + res.status);
  return res;
}
async function check(label, run) {
  try {
    console.log('OK', label, await run());
  } catch (e) {
    console.error('ERRORE', label, e.message);
    process.exitCode = 1;
  }
}
await check('Frontend', async () => {
  if (!(await (await get('/')).text()).includes('id="root"')) throw Error('Pagina React assente');
  return base;
});
await check('Backend', async () => {
  if (!(await (await get('/api/health')).json()).ok) throw Error('API non pronta');
  return 'online';
});
await check('Annunci', async () => {
  const jobs = await (await get('/api/jobs')).json();
  const bar = jobs.find(j => j.photo === -1 && j.testOnly);
  if (!bar?.accepted_boosts.length) throw Error('Quiz Barista assente');
  const offers = jobs.filter(j => j.opening);
  const eligible = offers.filter(j => j.accepted_boosts.some(b => b.id === bar.accepted_boosts[0].id));
  if (new Set(offers.map(j => j.opening.logo)).size !== openings.length || eligible.length !== 3)
    throw Error('Verificare aziende demo e Boost associati');
  await Promise.all(offers.map(async j => {
    const res = await get('/marchi/' + j.opening.logo + '.svg');
    if (!res.headers.get('content-type')?.includes('image/svg+xml')) throw Error(j.opening.logo);
  }));
  return offers.length + ' offerte demo con logo, ' + eligible.length + ' per Bartending Base';
});
await check('Certificato', async () => {
  const c = await (await get('/api/certificates/CLD-2026-A7F3C1')).json();
  if (c.code !== 'CLD-2026-A7F3C1') throw Error('Codice demo mancante');
  return c.code;
});
await check('Energia', async () => (await (await get('/api/energy')).json()).mode);
if ((process.env.DEMO_PASSWORD?.trim().length ?? 0) < 6)
  console.warn('AVVISO Per ricreare gli account serve DEMO_PASSWORD. Gli account esistenti non vengono modificati.');
