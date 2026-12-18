import { demoPassword } from './demo-accounts.js';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { supabase } from '../src/lib/supabase.js';
import { companies } from '../src/config/demoCompanies.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
const db = supabase();
const must = ({data, error}) => { if (error) throw error; return data; };
const catalog = must(await db.from('tests').select('*').is('company_id', null));
const users = new Map();
for (let page = 1; ; page++) {
  const batch = must(await db.auth.admin.listUsers({page, perPage: 500})).users;
  for (const user of batch) users.set(user.email, user);
  if (batch.length < 500) break;
}
for (const {name, vat, ateco, title, city, requirements, catalog: sector} of companies) {
  const email = 'clauders-demo-' + vat + '@example.invalid';
  let user = users.get(email);
  const existing = must(await db.from('companies').select('id,name').eq('vat', vat).maybeSingle());
  if ((user && user.app_metadata?.demoVat !== vat) ||
      (existing && (existing.id !== user?.id || existing.name !== name))) throw Error('Conflitto: ' + name);
  if (user) must(await db.auth.admin.updateUserById(user.id, { password: demoPassword() }));
  else user = must(await db.auth.admin.createUser({
    email, password: demoPassword(), email_confirm: true, app_metadata: {demoVat: vat},
  })).user;
  const company_id = user.id;
  if (!existing) must(await db.from('companies').insert({id: company_id, name, vat, ateco, status:'active', plan:'platform_pack'}));
  const source = sector && catalog.find(t => t.sector === sector && t.questions?.length &&
    (sector === 'Fitness' ? /^Personal Trainer/i : /^Installatore fotovoltaico/i).test(t.title));
  if (!source) { console.log(name, 'anteprima'); continue; }
  const pos = must(await db.from('positions').select('id').eq('company_id',company_id).eq('title',title).maybeSingle());
  if (pos) continue;
  let test = must(await db.from('tests').select('id').eq('company_id',company_id).eq('source_id',source.id).maybeSingle());
  const {duration_sec, pass_score, questions} = source;
  if (!test) test = must(await db.from('tests').insert({
    company_id, source_id: source.id, title: source.title, sector, duration_sec, pass_score, questions,
  }).select('id').single());
  must(await db.from('positions').insert({company_id, title, city, requirements, test_id:test.id, accepted_boosts:[source.id]}));
  console.log(name, source.title);
}
