import { Router } from 'express';

// Auth = token nel path. ponytail: stub 501 → implementare in feat/api-attempts
const nope = (_req: any, res: any) => res.status(501).json({ error: 'Non implementato: feat/api-attempts' });

const r = Router();
r.get('/attempts/:token', nope);
r.post('/attempts/:token/start', nope);
r.patch('/attempts/:token/answers', nope);
r.post('/attempts/:token/tab-switch', nope);
r.post('/attempts/:token/submit', nope);
export default r;
