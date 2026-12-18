// Seed del catalogo: pacchetti pronti + mini test della demo.
// Uso: npm run seed (dalla cartella backend)  |  Docker: docker compose exec backend npm run seed
// Idempotente: un test di catalogo con lo stesso titolo non viene reinserito.
import { squatQuestions } from '../src/config/squatQuestion.js';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { validateTest } from '../src/lib/validateTest.js';
import { supabase } from '../src/lib/supabase.js';

dotenv.config({ path: resolve(process.cwd(), '../.env') });

const CATALOG = [
  {
    title: 'Personal Trainer – Tecnica degli esercizi',
    sector: 'Fitness',
    price: 0,
    duration_sec: 600,
    pass_score: 60,
    questions: [
      ...squatQuestions,
      {
        id: 'pt4', type: 'tf', points: 5,
        prompt: 'Nel plank il bacino deve restare in linea con spalle e caviglie.',
        correct: true,
      },
      {
        id: 'pt5', type: 'mc', points: 5,
        prompt: 'Per un principiante che punta all\'ipertrofia, quale schema è più indicato?',
        options: ['1 serie da 20', '3 serie da 8-12', '5 serie da 3', '10 serie da 1'],
        correct: 1,
      },
      {
        id: 'pt6', type: 'tf', points: 5,
        prompt: 'Il riscaldamento si può saltare se il carico è leggero.',
        correct: false,
      },
    ],
  },
  {
    title: 'Installatore fotovoltaico – Sicurezza e cablaggio',
    sector: 'Energie rinnovabili',
    price: 0,
    duration_sec: 600,
    pass_score: 60,
    questions: [
      {
        id: 'fv3', type: 'tf', points: 5,
        prompt: 'Prima di intervenire sul lato DC bisogna aprire il sezionatore e verificare l\'assenza di tensione.',
        correct: true,
      },
      {
        id: 'fv4', type: 'mc', points: 5,
        prompt: 'Collegando più moduli in serie, cosa succede alla tensione della stringa?',
        options: ['Si somma', 'Resta uguale', 'Si dimezza', 'Si annulla'],
        correct: 0,
      },
      {
        id: 'fv5', type: 'tf', points: 5,
        prompt: 'Per lavorare in quota sul tetto servono DPI anticaduta (imbracatura e linea vita).',
        correct: true,
      },
      {
        id: 'fv6', type: 'mc', points: 5,
        prompt: 'Quale dispositivo protegge l\'impianto dalle sovratensioni?',
        options: ['SPD (scaricatore di sovratensione)', 'Inverter', 'Contatore', 'Ottimizzatore'],
        correct: 0,
      },
    ],
  },
  {
    // solo mc/tf: niente video, va bene anche per il piano standard
    title: 'Barista caffetteria – Basi del servizio',
    sector: 'Ristorazione',
    price: 0,
    duration_sec: 300,
    pass_score: 60,
    questions: [
      {
        id: 'bar1', type: 'mc', points: 10,
        prompt: 'Quanto dura circa l\'estrazione di un espresso corretto?',
        options: ['5-10 secondi', '20-30 secondi', '45-60 secondi', '2 minuti'],
        correct: 1,
      },
      {
        id: 'bar2', type: 'mc', points: 10,
        prompt: 'Un cappuccino classico è composto da:',
        options: ['Espresso, latte montato e schiuma', 'Espresso e acqua calda', 'Solo latte montato', 'Espresso e panna'],
        correct: 0,
      },
      {
        id: 'bar3', type: 'tf', points: 5,
        prompt: 'Il latte per il cappuccino va scaldato fino a farlo bollire.',
        correct: false,
      },
      {
        id: 'bar4', type: 'mc', points: 10,
        prompt: 'Un cliente segnala un\'allergia alle proteine del latte. Cosa fai?',
        options: [
          'Uso meno latte',
          'Propongo una bevanda vegetale e uso lancia e bricco puliti',
          'Gli dico che il caffè non contiene latte e servo come al solito',
          'Rifiuto l\'ordine',
        ],
        correct: 1,
      },
      {
        id: 'bar5', type: 'tf', points: 5,
        prompt: 'La lancia vapore va spurgata e pulita dopo ogni utilizzo.',
        correct: true,
      },
      {
        id: 'bar6', type: 'mc', points: 10,
        prompt: 'Se l\'espresso esce troppo velocemente e acquoso, cosa regoli per primo?',
        options: ['Rendo la macinatura più fine', 'Rendo la macinatura più grossa', 'Aumento la temperatura della tazza', 'Uso più acqua'],
        correct: 0,
      },
    ],
  },
];

// La prova demo da 0 € non è più nel catalogo: resta solo come test proprio di GreenFit (seed-demo.js).
// Le copie già comprate restano alle aziende (source_id torna null, on delete set null).
const { error: e0 } = await supabase().from('tests').delete().is('company_id', null).eq('title', 'Prova demo – Personal Trainer');
if (e0) throw e0;

for (const t of CATALOG) {
  const err = validateTest(t); // stesse regole del backend
  if (err) throw new Error(`${t.title}: ${err}`);
  const { data: found, error: e1 } = await supabase().from('tests').select('id')
    .is('company_id', null).eq('title', t.title).maybeSingle();
  if (e1) throw e1;
  if (found) {
    console.log(`= già presente: ${t.title}`);
    continue;
  }
  const { error: e2 } = await supabase().from('tests').insert({ ...t, company_id: null });
  if (e2) throw e2;
  console.log(`+ inserito: ${t.title}`);
}
