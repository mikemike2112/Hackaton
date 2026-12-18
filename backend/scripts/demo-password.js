// Sincronizza solo le credenziali demo, senza ripristinare dati o ruoli.
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { ADMIN, COMPANIES, demoPassword } from './demo-accounts.js';
import { companies, interactiveCompany } from '../src/config/demoCompanies.js';
import { supabase } from '../src/lib/supabase.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
const password = demoPassword();
const db = supabase();
const must = ({data, error}) => { if (error) throw Error(error.message); return data; };
const targets = [];
for (let page = 1; ; page++) {
  const { users } = must(await db.auth.admin.listUsers({ page, perPage: 500 }));
  for (const user of users) {
    const { email, app_metadata: meta } = user;
    if (email === ADMIN && meta?.role === 'admin') targets.push(user.id);
    else if (COMPANIES.some(c => c.email === email)) {
      const expected = COMPANIES.find(c => c.email === email);
      const company = must(await db.from('companies').select('vat,name').eq('id', user.id).maybeSingle());
      if (company?.vat === expected.vat && company.name === expected.name) targets.push(user.id);
    } else if (meta?.clauders_seed === 'candidates-v1' && /^clauders-candidate-[0-7]@example\.invalid$/.test(email)) {
      targets.push(user.id);
    } else if ([...companies, interactiveCompany].some(c =>
      c.vat === meta?.demoVat && email === 'clauders-demo-' + c.vat + '@example.invalid')) targets.push(user.id);
  }
  if (users.length < 500) break;
}
if (!targets.length) throw Error('Nessun account demo riconosciuto');
for (const id of targets) must(await db.auth.admin.updateUserById(id, { password }));
console.log('Account demo aggiornati:', targets.length);
