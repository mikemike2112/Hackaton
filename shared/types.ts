// Tipi condivisi frontend/backend. Modificarli SOLO avvisando gli altri (vedi LINEUP.md).

export type Plan = 'standard' | 'pro';
export type CompanyStatus = 'pending_review' | 'active' | 'rejected';
export type EnergyMode = 'SOLAR' | 'ECO' | 'FAILOVER';
export type QuestionType = 'mc' | 'tf' | 'video_mc' | 'video_spot' | 'image_mc' | 'image_tf' | 'scene';

export interface Company {
  id: string;
  name: string;
  vat: string;
  ateco: string;
  status: CompanyStatus;
  plan: Plan;
  reject_reason?: string | null;
}

// Domanda completa (lato datore / DB). Contiene le soluzioni.
interface QuestionBase {
  id: string;
  prompt: string;
  points: number;
  media?: string; // path in Supabase Storage (video o immagine)
}
export interface McQuestion extends QuestionBase { type: 'mc' | 'video_mc' | 'image_mc'; options: string[]; correct: number }
export interface TfQuestion extends QuestionBase { type: 'tf' | 'image_tf'; correct: boolean }
export interface SpotQuestion extends QuestionBase { type: 'video_spot'; media: string; correct_sec: number; tolerance: number }
// Scena interattiva: una domanda per oggetto. Le domande con la stessa scena (media) formano una stanza:
// il candidato clicca l'oggetto (hotspot, in % dell'immagine), risponde e l'oggetto sparisce.
// Con options = scelta multipla corretta in automatico; senza = risposta aperta (testo), valutata dal datore.
export interface SceneQuestion extends QuestionBase {
  type: 'scene'; media: string; title?: string
  layer: string // immagine trasparente dell'oggetto, grande quanto la scena
  hotspot: { x: number; y: number; w: number; h: number }
  options?: string[]; correct?: number
}
export type Question = McQuestion | TfQuestion | SpotQuestion | SceneQuestion;

// Domanda inviata al candidato: MAI correct / correct_sec / tolerance.
export type PublicQuestion =
  | Omit<McQuestion, 'correct'>
  | Omit<TfQuestion, 'correct'>
  | Omit<SpotQuestion, 'correct_sec' | 'tolerance'>
  | Omit<SceneQuestion, 'correct'>;

export interface Test {
  id: string;
  company_id: string | null; // null = catalogo
  title: string;
  sector?: string | null;
  price?: number | null;
  source_id?: string | null;
  duration_sec: number;
  pass_score: number;
  questions: Question[];
}

export interface Position {
  id: string;
  company_id: string;
  test_id: string;
  title: string;
  accepted_boosts: string[]; // id di test del CATALOGO accettati come idonei (005)
  requirements: string | null; // "Richiede: …" sulla card colloquio
  city: string | null;
}

// --- Boost (005): certificato riutilizzabile. Il candidato non ha account: si identifica coi suoi codici CLD-…
// GET /boosts?codes=A,B
export interface Boost {
  code: string; // CLD-AAAA-XXXXXX
  boost_id: string; // id del pacchetto di catalogo d'origine (o del test, se proprio dell'azienda)
  title: string;
  sector: string | null;
  company_name: string; // azienda che ha emesso il certificato
  candidate_name: string;
  score: number; // %
  issued_at: string;
}

// GET /jobs?codes=A,B – posizioni pubbliche di aziende attive
export interface Job {
  preview?: boolean;
  boost_preview?: string;
  codeCover?: boolean;
  testOnly?: boolean;
  opening?: { brand: string; logo: string };
  photo?: number;
  id: string;
  title: string;
  company_name: string;
  sector: string | null;
  city: string | null;
  requirements: string | null;
  accepted_boosts: { id: string; title: string }[];
  matching_codes: string[]; // miei codici che questa posizione accetta (vuoto = nessuno)
  request_status: InterviewStatus | null; // mia richiesta già inviata
}

export type InterviewStatus = 'pending' | 'accepted' | 'declined';

// POST /interview-requests (pubblico) · GET /positions/:id/requests (datore) · PATCH /interview-requests/:id (datore)
export interface InterviewRequest {
  id: string;
  position_id: string;
  position_title: string;
  cert_code: string;
  boost_title: string;
  candidate_name: string;
  email: string;
  message: string | null;
  status: InterviewStatus;
  created_at: string;
}

// GET /messages?codes=A,B – chat demo (solo lettura)
export interface Message {
  id: string;
  company_name: string;
  body: string;
  from_company: boolean;
  sent_at: string;
}

// Risposta: v = indice opzione (mc, image_mc, scene con opzioni), boolean (tf, image_tf), testo (scene aperta), secondi (video_spot); ms = tempo impiegato.
export interface Answer { v: number | boolean | string; ms: number } // string = risposta aperta (scene)

export interface Attempt {
  id: string;
  position_id: string;
  email: string;
  token: string;
  expires_at: string;
  started_at: string | null;
  deadline: string | null;
  submitted_at: string | null;
  answers: Record<string, Answer>;
  score: number | null;
  tab_switches: number;
  energy_wh: number | null;
  co2_g: number | null;
}

// GET /attempts/:token
export interface CandidateTest {
  linked?: boolean;
  title: string;
  duration_sec: number;
  started_at: string | null;
  deadline: string | null;
  submitted_at: string | null;
  questions: PublicQuestion[];
  answers: Record<string, Answer>; // risposte già salvate dal candidato
  // esito noto solo dopo la consegna (null prima); MAI il punteggio numerico (D8, D24)
  passed: boolean | null;
  cert_code: string | null; // solo se superato
  now: string; // ora del server: il countdown non dipende dall'orologio del dispositivo
}

// POST /attempts/:token/submit
export interface SubmitResult {
  submitted_at: string;
  passed: boolean;
  cert_code: string | null;
}

// GET /certificates/:code (pubblico, D24)
export interface Certificate {
  code: string;
  candidate_name: string;
  test_title: string;
  sector: string | null;
  company_name: string;
  score: number; // in %
  pass_score: number;
  duration_ms: number | null;
  issued_at: string;
  co2_g: number | null;
}

// GET /positions/:id/results
export interface ResultRow {
  email: string;
  candidate_name: string | null;
  cert_code: string | null;
  score: number | null;
  submitted_at: string | null;
  duration_ms: number | null;
  tab_switches: number;
  co2_g: number | null;
}

// GET /energy
export interface EnergyState {
  ts: string;
  pv_w: number;
  battery_pct: number;
  load_w: number;
  mode: EnergyMode;
  solar_share_pct: number; // % servita dal sole nelle ultime 24h (dalle letture del DB energia locale)
}

// GET /energy/history?hours=24 – letture del DB energia locale (SQLite), una ogni 30 s
export type EnergyReading = Omit<EnergyState, 'solar_share_pct'>;
