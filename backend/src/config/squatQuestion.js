export const squatQuestion = {
  id: 'squat-talloni-v1',
  type: 'video_mc',
  media: 'catalog/fitness/squat-635479aac85c.mp4',
  points: 10,
  prompt: 'Osserva i talloni durante lo squat a corpo libero. Quale errore di appoggio noti?',
  options: [
    'I talloni si sollevano durante la discesa.',
    'I talloni si sollevano solo nel punto più basso.',
    'I talloni si sollevano durante la risalita.',
    'Nessun errore. I talloni restano a terra per tutto il movimento.',
  ],
  correct: 3,
};

export const squatErrorQuestion = {
  id: 'squat-errore-v1',
  type: 'video_spot',
  media: 'catalog/fitness/squat-5ee3de099b11.mp4',
  points: 10,
  prompt: 'Osserva il piede in primo piano. Premi «Errore qui!» quando il tallone è chiaramente sollevato da terra.',
  correct_sec: 2.7,
  tolerance: 1.1,
};

export const squatQuestions = [squatQuestion, squatErrorQuestion];
export const isSquatMedia = path => squatQuestions.some(q => q.media === path);
