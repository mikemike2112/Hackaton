// Piano: 'standard' | 'platform' | 'platform_pack' (vedi shared/types.ts)
export const PLANS = {
  standard: { video: false, catalog: false },
  platform: { video: true, catalog: false },
  platform_pack: { video: true, catalog: true },
};

// Tipi di domanda ammessi dal piano.
export function allowedQuestionTypes(plan) {
  return PLANS[plan].video ? ['mc', 'tf', 'video_mc', 'video_spot'] : ['mc', 'tf'];
}
