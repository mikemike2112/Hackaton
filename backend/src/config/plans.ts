import type { Plan, QuestionType } from '../../../shared/types';

export const PLANS: Record<Plan, { video: boolean; catalog: boolean }> = {
  standard: { video: false, catalog: false },
  platform: { video: true, catalog: false },
  platform_pack: { video: true, catalog: true },
};

// Tipi di domanda ammessi dal piano.
export function allowedQuestionTypes(plan: Plan): QuestionType[] {
  return PLANS[plan].video ? ['mc', 'tf', 'video_mc', 'video_spot'] : ['mc', 'tf'];
}
