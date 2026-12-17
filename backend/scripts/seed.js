// Seed del catalogo: pacchetti pronti + mini test della demo.
// Uso: npm run seed (dalla cartella backend)  |  Docker: docker compose exec backend npm run seed
// Idempotente: un test di catalogo con lo stesso titolo non viene reinserito.
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { validateTest } from '../src/lib/validateTest.js';
import { supabase } from '../src/lib/supabase.js';

dotenv.config({ path: resolve(process.cwd(), '../.env') });

// ponytail: video PROVVISORIO (CC0, MDN) per tutte le domande video → sostituire con le riprese vere
// e aggiornare correct_sec al secondo esatto dell'errore.
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';

const CATALOG = [
  {
    title: 'Personal Trainer – Tecnica degli esercizi',
    sector: 'Fitness',
    price: 299,
    duration_sec: 600,
    pass_score: 60,
    questions: [
      {
        id: 'pt1', type: 'video_mc', media: VIDEO, points: 10,
        prompt: 'Squat con bilanciere: quale errore di esecuzione vedi nel video?',
        options: [
          'Ginocchia in valgo', 'Talloni che si sollevano', 'Schiena che si arrotonda', 'Discesa troppo veloce',
          'Sguardo verso il basso', 'Bilanciere troppo alto sul collo', 'Piedi troppo stretti',
          'Bacino che "ammicca" in fondo', 'Respirazione trattenuta male', 'Nessun errore',
        ],
        correct: 0,
      },
      {
        id: 'pt2', type: 'video_spot', media: VIDEO, points: 10,
        prompt: 'Stacco da terra: ferma il video nell\'istante in cui la schiena perde la posizione neutra.',
        correct_sec: 3, tolerance: 1.5,
      },
      {
        id: 'pt3', type: 'video_mc', media: VIDEO, points: 10,
        prompt: 'Push-up: l\'esecuzione nel video è corretta?',
        options: ['Gomiti troppo aperti', 'Bacino che cede verso il basso', 'Range di movimento incompleto', 'Testa in avanti', 'Nessun errore'],
        correct: 4,
      },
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
    price: 349,
    duration_sec: 600,
    pass_score: 60,
    questions: [
      {
        id: 'fv1', type: 'video_mc', media: VIDEO, points: 10,
        prompt: 'Quale errore di installazione compare nel video?',
        options: [
          'Connettori MC4 di marche diverse', 'Cavo DC esposto senza protezione UV',
          'Struttura senza messa a terra', 'Moduli parzialmente ombreggiati', 'Nessun errore',
        ],
        correct: 2,
      },
      {
        id: 'fv2', type: 'video_spot', media: VIDEO, points: 10,
        prompt: 'Ferma il video quando l\'installatore interviene sul quadro senza aver aperto il sezionatore DC.',
        correct_sec: 3, tolerance: 1.5,
      },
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
    // Mini test della demo: superato → certificato (D24). Gratuito e breve.
    title: 'Prova demo – Personal Trainer',
    sector: 'Fitness',
    price: 0,
    duration_sec: 120,
    pass_score: 60,
    questions: [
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
  },
];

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
