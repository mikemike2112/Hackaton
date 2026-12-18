// Supabase conserva i codici storici. L'API espone solo Standard e Pro.
const pro = { video: true, catalog: true };
export const PLANS = {
  standard: { video: false, catalog: false },
  pro, platform: pro, platform_pack: pro,
};

export function publicCompany(company) {
  return { ...company, plan: company.plan === 'standard' ? 'standard' : 'pro' };
}

// Tipi di domanda ammessi dal piano.
export function allowedQuestionTypes(plan) {
  // immagini in tutti i piani: pesano poco (green)
  const base = ['mc', 'tf', 'image_mc', 'image_tf', 'scene'];
  return PLANS[plan].video ? [...base, 'video_mc', 'video_spot'] : base;
}
