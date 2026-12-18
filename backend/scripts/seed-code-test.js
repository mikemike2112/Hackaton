// Sample informatica: pacchetto di catalogo "trova l'errore nel codice" con domande a immagine (image_mc / image_tf),
// copiato nell'azienda demo Pixel Porto con una posizione. Idempotente: si può rilanciare.
// Uso: npm run seed:code (dopo npm run seed e seed-companies)
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { supabase } from '../src/lib/supabase.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
const db = supabase();
const must = ({ data, error }) => { if (error) throw error; return data; };

const TITLE = "Sviluppatore web – Trova l'errore nel codice";
const COMPANY_VAT = '99000000007'; // Demo Pixel Porto (config/demoCompanies.js)
const POSITION = 'Sviluppatore web junior – debug';

// ponytail: immagini generate qui come SVG (niente file binari in repo). Sono nostre, nessuno script dentro.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function codeSvg(title, lines) {
  const h = 70 + lines.length * 30;
  const rows = lines.map((l, i) =>
    `<text x="20" y="${78 + i * 30}" fill="#6b7a8f">${String(i + 1).padStart(2, ' ')}</text>` +
    `<text x="64" y="${78 + i * 30}" fill="#e6edf3" xml:space="preserve">${esc(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="${h}" viewBox="0 0 760 ${h}" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="18">` +
    `<rect width="760" height="${h}" rx="14" fill="#0d1117"/>` +
    `<circle cx="24" cy="22" r="6" fill="#ff5f56"/><circle cx="44" cy="22" r="6" fill="#ffbd2e"/><circle cx="64" cy="22" r="6" fill="#27c93f"/>` +
    `<text x="90" y="27" fill="#8b949e" font-size="15">${esc(title)}</text>${rows}</svg>`;
}

const LINES = ['Riga 1', 'Riga 2', 'Riga 3', 'Riga 4', 'Riga 5', 'Nessun errore'];
const items = [
  { file: 'loop.svg', code: ['somma.js', [
    'function somma(numeri) {',
    '  let totale = 0;',
    '  for (let i = 0; i <= numeri.length; i++) {',
    '    totale += numeri[i];',
    '  }',
    '  return totale;',
    '}']],
    q: { type: 'image_mc', prompt: 'La funzione restituisce NaN. In quale riga si trova l\'errore?', options: LINES, correct: 2, points: 10 } },
  { file: 'if.svg', code: ['accesso.js', [
    'const utente = { nome: "Sara", eta: 16 };',
    '',
    'if (utente.eta = 18) {',
    '  console.log("Accesso consentito");',
    '}']],
    q: { type: 'image_mc', prompt: 'Il messaggio compare anche per i minorenni. Qual è l\'errore?', options: [
      'Manca il punto e virgola a riga 1',
      'A riga 3 c\'è un\'assegnazione (=) invece di un confronto (>= o ===)',
      'console.log non si può usare dentro un if',
      'Le stringhe vanno scritte con apici singoli',
      'Nessun errore',
    ], correct: 1, points: 10 } },
  { file: 'media.svg', code: ['media.py', [
    'def media(voti):',
    '    if not voti:',
    '        return 0',
    '    return sum(voti) / len(voti)',
    '',
    'print(media([7, 8, 9]))  # 8.0']],
    q: { type: 'image_tf', prompt: 'Il codice è corretto e gestisce anche la lista vuota.', correct: true, points: 5 } },
  { file: 'delete.svg', code: ['pulizia.sql', [
    '-- Elimina solo l\'utente con id 42',
    'BEGIN;',
    'DELETE FROM utenti;',
    'COMMIT;']],
    q: { type: 'image_mc', prompt: 'Cosa succede eseguendo questo script?', options: [
      'Viene eliminato solo l\'utente 42',
      'Vengono eliminati tutti gli utenti: manca la clausola WHERE id = 42',
      'Errore di sintassi: DELETE richiede l\'asterisco',
      'Non succede niente finché non si esegue ROLLBACK',
    ], correct: 1, points: 10 } },
  { file: 'fetch.svg', code: ['profilo.js', [
    'async function caricaProfilo(id) {',
    '  const risposta = fetch(`/api/utenti/${id}`);',
    '  const dati = await risposta.json();',
    '  return dati.nome;',
    '}']],
    q: { type: 'image_mc', prompt: 'La funzione va in errore: "risposta.json is not a function". In quale riga si trova l\'errore?', options: LINES, correct: 1, points: 10 } },
  { file: 'img.svg', code: ['index.html', [
    '<header>',
    '  <img src="logo.png">',
    '  <h1>Pixel Porto</h1>',
    '</header>']],
    q: { type: 'image_tf', prompt: 'Il codice rispetta le regole base di accessibilità.', correct: false, points: 5 } },
];

// carica le immagini nel bucket privato (al candidato arrivano come signed URL)
const questions = [];
for (const [i, { file, code, q }] of items.entries()) {
  const media = `catalog/informatica/${file}`;
  must(await db.storage.from('media').upload(media, Buffer.from(codeSvg(...code)), { contentType: 'image/svg+xml', upsert: true }));
  questions.push({ id: `code-${i + 1}`, media, ...q });
}

const test = { title: TITLE, sector: 'Informatica', price: 249, duration_sec: 600, pass_score: 60, questions };
let catalog = must(await db.from('tests').select('id').is('company_id', null).eq('title', TITLE).maybeSingle());
if (catalog) must(await db.from('tests').update(test).eq('id', catalog.id));
else catalog = must(await db.from('tests').insert({ ...test, company_id: null }).select('id').single());
console.log('catalogo', catalog.id);

const company = must(await db.from('companies').select('id,name').eq('vat', COMPANY_VAT).maybeSingle());
if (!company) { console.log('Demo Pixel Porto assente: lancia prima seed-companies.js'); process.exit(0); }
const own = { company_id: company.id, source_id: catalog.id, title: TITLE, sector: 'Informatica', duration_sec: 600, pass_score: 60, questions };
let copy = must(await db.from('tests').select('id').eq('company_id', company.id).eq('source_id', catalog.id).maybeSingle());
if (copy) must(await db.from('tests').update(own).eq('id', copy.id));
else copy = must(await db.from('tests').insert(own).select('id').single());
const pos = must(await db.from('positions').select('id').eq('company_id', company.id).eq('title', POSITION).maybeSingle());
if (!pos) must(await db.from('positions').insert({
  company_id: company.id, title: POSITION, city: 'Ancona', requirements: 'JavaScript, SQL, HTML',
  test_id: copy.id, accepted_boosts: [catalog.id],
}));
console.log(company.name, '→', POSITION);
