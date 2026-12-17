// Tipi condivisi frontend/backend. Modificarli SOLO avvisando gli altri (vedi LINEUP.md).

export type Plan = 'standard' | 'platform' | 'platform_pack';
export type CompanyStatus = 'pending_review' | 'active' | 'rejected';
export type EnergyMode = 'SOLAR' | 'ECO' | 'FAILOVER';
export type QuestionType = 'mc' | 'tf' | 'video_mc' | 'video_spot';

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
  media?: string; // path in Supabase Storage
}
export interface McQuestion extends QuestionBase { type: 'mc' | 'video_mc'; options: string[]; correct: number }
export interface TfQuestion extends QuestionBase { type: 'tf'; correct: boolean }
export interface SpotQuestion extends QuestionBase { type: 'video_spot'; media: string; correct_sec: number; tolerance: number }
export type Question = McQuestion | TfQuestion | SpotQuestion;

// Domanda inviata al candidato: MAI correct / correct_sec / tolerance.
export type PublicQuestion =
  | Omit<McQuestion, 'correct'>
  | Omit<TfQuestion, 'correct'>
  | Omit<SpotQuestion, 'correct_sec' | 'tolerance'>;

export interface Test {
  id: string;
  company_id: string | null; // null = catalogo
  title: string;
  sector?: string | null;
  price?: number | null;
  duration_sec: number;
  pass_score: number;
  questions: Question[];
}

export interface Position {
  id: string;
  company_id: string;
  test_id: string;
  title: string;
}

// Risposta: v = indice opzione (mc), boolean (tf), secondi (video_spot); ms = tempo impiegato.
export interface Answer { v: number | boolean; ms: number }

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
  solar_share_pct: number; // % servita dal sole nelle ultime 24h
}
