import type { Answer, PublicQuestion, Question } from '../../../shared/types';

// Toglie correct / correct_sec / tolerance prima di inviare al candidato.
export function stripSolutions(questions: Question[]): PublicQuestion[] {
  return questions.map((q) => {
    if (q.type === 'video_spot') {
      const { correct_sec, tolerance, ...pub } = q;
      return pub;
    }
    const { correct, ...pub } = q;
    return pub as PublicQuestion;
  });
}

function isCorrect(q: Question, a: Answer): boolean {
  switch (q.type) {
    case 'video_spot': return typeof a.v === 'number' && Math.abs(a.v - q.correct_sec) <= q.tolerance;
    default: return a.v === q.correct; // mc, video_mc, tf
  }
}

// Punteggio 0-100, pesato per points. Domande senza risposta = 0.
export function scoreAttempt(questions: Question[], answers: Record<string, Answer>): number {
  const total = questions.reduce((s, q) => s + q.points, 0);
  if (!total) return 0;
  const got = questions.reduce((s, q) => {
    const a = answers[q.id];
    return s + (a && isCorrect(q, a) ? q.points : 0);
  }, 0);
  return Math.round((got / total) * 100);
}
