// Piano: 'standard' | 'platform' | 'platform_pack' (vedi shared/types.ts)
export const PLANS = {
  standard: { video: false, catalog: false },
  platform: { video: true, catalog: false },
  platform_pack: { video: true, catalog: true },
};

// Tipi di domanda ammessi dal piano.
export function allowedQuestionTypes(plan) {
  // immagini in tutti i piani: pesano poco (green)
  const base = ['mc', 'tf', 'image_mc', 'image_tf', 'scene'];
  return PLANS[plan].video ? [...base, 'video_mc', 'video_spot'] : base;
}
