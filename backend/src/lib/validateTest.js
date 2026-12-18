import { randomUUID } from 'node:crypto';
import { allowedQuestionTypes } from '../config/plans.js';

const TYPES = ['mc', 'tf', 'video_mc', 'video_spot', 'image_mc', 'image_tf', 'scene'];
const pct = (v) => num(v) && v >= 0 && v <= 100;
const str = (v) => typeof v === 'string' && v.trim() !== '';
const num = (v) => typeof v === 'number' && Number.isFinite(v);

// Errore di una domanda (senza prefisso) o null.
function validateQuestion(q) {
  if (!q || typeof q !== 'object') return 'non valida';
  if (!TYPES.includes(q.type)) return 'tipo non valido';
  if (!num(q.points) || q.points <= 0) return 'punti non validi';
  if (q.id !== undefined && !str(q.id)) return 'id non valido';
  if (q.type !== 'video_spot' && !str(q.prompt)) return 'testo mancante';
  // scena: con opzioni si corregge da sola, senza è a risposta aperta (valutazione del datore)
  if (q.type === 'mc' || q.type === 'video_mc' || q.type === 'image_mc' || (q.type === 'scene' && q.options !== undefined)) {
    const o = q.options;
    if (!Array.isArray(o) || o.length < 2 || o.length > 12 || !o.every(str)) return 'opzioni mancanti';
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= o.length) return 'risposta corretta non valida';
  }
  if ((q.type === 'tf' || q.type === 'image_tf') && typeof q.correct !== 'boolean') return 'risposta corretta non valida';
  if ((q.type === 'video_mc' || q.type === 'video_spot') && !str(q.media)) return 'video mancante';
  if ((q.type === 'image_mc' || q.type === 'image_tf') && !str(q.media)) return 'immagine mancante';
  if (q.type === 'scene') {
    if (!str(q.media) || !str(q.layer)) return 'immagini della scena mancanti';
    const h = q.hotspot;
    if (!h || ![h.x, h.y, h.w, h.h].every(pct) || h.w === 0 || h.h === 0) return 'area cliccabile non valida';
    if (q.title !== undefined && !str(q.title)) return 'titolo non valido';
  }
  if (q.type === 'video_spot') {
    if (!num(q.correct_sec) || q.correct_sec < 0) return 'secondo corretto non valido';
    if (!num(q.tolerance) || q.tolerance <= 0) return 'tolleranza non valida';
  }
  return null;
}

// Ritorna il motivo dell'errore o null. Il gating del piano è a parte (disallowedTypes → 403).
export function validateTest(body) {
  const { title, sector, duration_sec, pass_score, questions } = body ?? {};
  if (!str(title)) return 'Titolo obbligatorio';
  if (sector != null && typeof sector !== 'string') return 'Settore non valido';
  if (!Number.isInteger(duration_sec) || duration_sec <= 0) return 'Durata non valida';
  if (pass_score != null && (!Number.isInteger(pass_score) || pass_score < 0 || pass_score > 100)) {
    return 'Soglia di superamento non valida (0-100)';
  }
  if (!Array.isArray(questions) || !questions.length) return 'Serve almeno una domanda';
  if (questions.length > 100) return 'Massimo 100 domande';
  const ids = new Set();
  for (const [i, q] of questions.entries()) {
    const err = validateQuestion(q);
    if (err) return `Domanda ${i + 1}: ${err}`;
    if (q.id !== undefined) {
      if (ids.has(q.id)) return `Domanda ${i + 1}: id duplicato`;
      ids.add(q.id);
    }
  }
  return null;
}

// Oggetto pronto per l'insert (dopo validateTest). Genera gli id mancanti.
export function normalizeTest(body) {
  return {
    title: body.title.trim(),
    sector: body.sector?.trim() || null,
    duration_sec: body.duration_sec,
    pass_score: body.pass_score ?? 60,
    questions: body.questions.map((q) => ({ ...q, id: q.id ?? randomUUID() })),
  };
}

// Tipi di domanda non ammessi dal piano.
export function disallowedTypes(questions, plan) {
  const ok = allowedQuestionTypes(plan);
  return [...new Set(questions.map((q) => q.type).filter((t) => !ok.includes(t)))];
}
