// Toglie correct / correct_sec / tolerance prima di inviare al candidato.
export function stripSolutions(questions) {
  return questions.map((q) => {
    if (q.type === 'video_spot') {
      const { correct_sec, tolerance, ...pub } = q;
      return pub;
    }
    const { correct, ...pub } = q;
    return pub;
  });
}

// Scena senza opzioni = risposta aperta: la valuta il datore, fuori dal punteggio automatico.
export const isOpen = (q) => q.type === 'scene' && !q.options;

function isCorrect(q, a) {
  switch (q.type) {
    case 'video_spot': return typeof a.v === 'number' && Math.abs(a.v - q.correct_sec) <= q.tolerance;
    default: return a.v === q.correct; // mc, video_mc, image_mc, scene con opzioni, tf, image_tf
  }
}

// Punteggio 0-100, pesato per points. Domande senza risposta = 0.
export function scoreAttempt(questions, answers) {
  questions = questions.filter((q) => !isOpen(q));
  const total = questions.reduce((s, q) => s + q.points, 0);
  if (!total) return 0;
  const got = questions.reduce((s, q) => {
    const a = answers[q.id];
    return s + (a && isCorrect(q, a) ? q.points : 0);
  }, 0);
  return Math.round((got / total) * 100);
}
