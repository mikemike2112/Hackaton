import { demoPassword } from './demo-accounts.js';
// Eseguire dopo seed-companies.js, con gli account Demo e il catalogo standard.
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { supabase } from '../src/lib/supabase.js';
import { companies } from '../src/config/demoCompanies.js';
import { validateTest } from '../src/lib/validateTest.js';
import { scoreAttempt } from '../src/lib/questions.js';

dotenv.config({path:fileURLToPath(new URL('../../.env', import.meta.url))});
const db = supabase();
const must = ({data,error}) => { if (error) throw error; return data; };
const minutesAgo = n => new Date(Date.now() - n * 60000).toISOString();
const subjects = [
  ['Pasta fresca', ['La sfoglia si stende anche con il mattarello.', true], ['Le tagliatelle sono una pasta ripiena.', false], ['I ravioli possono contenere ricotta.', true]],
  ['Schemi elettrici', ['La resistenza si misura in volt.', false], ['Il simbolo A indica gli ampere.', true], ['Un circuito in serie ha un unico percorso di corrente.', true]],
  ['Organizzazione di reparto', ['Il passaggio di consegne agevola la continuità assistenziale.', true], ['Una cartella clinica è un documento pubblico.', false], ['Il turno notturno esclude la necessità di consegne.', false]],
  ['Sviluppo web', ['CSS gestisce la presentazione della pagina.', true], ['Un array JavaScript inizia con indice 1.', false], ['React supporta componenti riutilizzabili.', true]],
];
const positions = [];
for (const [i, [topic, ...items]] of subjects.entries()) {
  const {name, vat, city, sector, requirements, title} = companies[i*2];
  const {id:company_id} = must(await db.from('companies').select('id').eq('vat',vat).eq('name',name).single());
  const test = {title:'Demo · '+topic, sector, duration_sec:180, pass_score:60,
    questions:items.map(([prompt,correct],j)=>({id:'demo-'+i+'-'+j, type:'tf', prompt, correct, points:1}))};
  const err = validateTest(test);
  if (err) throw Error(err);
  const catalog = must(await db.from('tests').select('id').is('company_id',null).eq('title',test.title).maybeSingle())
    ?? must(await db.from('tests').insert({...test, price:0}).select('id').single());
  const copy = must(await db.from('tests').select('id').eq('company_id',company_id).eq('source_id',catalog.id).maybeSingle())
    ?? must(await db.from('tests').insert({...test,company_id,source_id:catalog.id}).select('id').single());
  const pos = must(await db.from('positions').select('id').eq('company_id',company_id).eq('title',title).maybeSingle())
    ?? must(await db.from('positions').insert({company_id,city,title,requirements,test_id:copy.id,accepted_boosts:[catalog.id]}).select('id').single());
  positions.push(pos.id);
}
const gym = must(await db.from('companies').select('id').eq('vat',companies[8].vat).eq('name',companies[8].name).single());
const fitness = must(await db.from('positions').select('id,accepted_boosts').eq('company_id',gym.id).eq('title',companies[8].title).single());
const target = must(await db.from('positions').select('id, companies!inner(name)').eq('companies.name','Demo Hotel Senigallia Srl')
  .contains('accepted_boosts',fitness.accepted_boosts).limit(1).maybeSingle());
const hasProfiles = !((await db.from('candidate_profiles').select('id').limit(1)).error);
const users = new Map();
for (let page=1; ; page++) {
  const {users:batch} = must(await db.auth.admin.listUsers({page, perPage:500}));
  for (const u of batch) users.set(u.email,u);
  if (batch.length < 500) break;
}
const names = ['Ada','Carlo','Daria','Elia','Fatima','Gioele','Iris','Leo'];
for (const [i,first] of names.entries()) {
  const email = 'clauders-candidate-'+i+'@example.invalid';
  const candidate_name = first+' Demo';
  const marker = 'candidates-v1';
  let user = users.get(email);
  if (user && user.app_metadata.clauders_seed !== marker) throw Error('Account estraneo al seed');
  if (user) must(await db.auth.admin.updateUserById(user.id, { password: demoPassword() }));
  else user = must(await db.auth.admin.createUser({ email, password:demoPassword(), email_confirm:true,
    user_metadata:{account_type:'candidate', full_name:candidate_name}, app_metadata:{clauders_seed:marker} })).user;
  const position_id = i < 3 ? fitness.id : positions[(i-3)%4];
  const {tests:test} = must(await db.from('positions').select('tests(questions,pass_score)').eq('id',position_id).single());
  const answers = Object.fromEntries(test.questions.filter((q,j)=>i<6 ? (i!==2 || j!==0) : j===0)
    .map(q=>[q.id,{v:q.correct ?? q.correct_sec}]));
  const score = scoreAttempt(test.questions,answers);
  const ago = 180+i*90;
  const fields = {position_id,email,candidate_name,token:randomBytes(24).toString('base64url'),
    expires_at:minutesAgo(-1440),started_at:minutesAgo(ago+2),deadline:minutesAgo(ago-1),submitted_at:minutesAgo(ago),
    answers,score,energy_wh:0.1,co2_g:0,tab_switches:i%2,
    cert_code:score>=test.pass_score ? 'CLD-2026-'+randomBytes(3).toString('hex').toUpperCase() : null,
    ...(hasProfiles ? {candidate_id:user.id} : {})};
  const {cert_code} = must(await db.from('attempts').select('cert_code').eq('email',email).eq('position_id',position_id).maybeSingle())
    ?? must(await db.from('attempts').insert(fields).select('cert_code').single());
  if (!target || !cert_code || i>=3) continue;
  const status = ['accepted','pending','declined'][i];
  const exists = must(await db.from('interview_requests').select('id').eq('position_id',target.id).eq('cert_code',cert_code).maybeSingle());
  if (!exists) must(await db.from('interview_requests').insert({position_id:target.id,cert_code,candidate_name,email,status,
    message:'Sono disponibile per la stagione estiva e per i turni del weekend.'}));
  const messages = must(await db.from('messages').select('id').eq('cert_code',cert_code).limit(1));
  if (!messages.length) must(await db.from('messages').insert([
    {cert_code,company_name:target.companies.name,from_company:true,body:'Grazie per la candidatura al ruolo di animatore fitness.',sent_at:minutesAgo(90)},
    {cert_code,company_name:target.companies.name,body:'Grazie a voi, resto disponibile per un colloquio.',from_company:false,sent_at:minutesAgo(75)},
    {cert_code,company_name:target.companies.name,from_company:true,body:['Possiamo sentirci venerdì alle 10?','Stiamo valutando le candidature.','La selezione si è conclusa. Ti ringraziamo per il tempo dedicato.'][i],sent_at:minutesAgo(50)},
  ]));
}
console.log({profilesReady:hasProfiles, hotel:!!target});
for (const table of ['companies','tests','positions','attempts','messages','interview_requests']) {
  const result = await db.from(table).select('id',{head:true,count:'exact'});
  must(result);
  console.log(table,result.count);
}
