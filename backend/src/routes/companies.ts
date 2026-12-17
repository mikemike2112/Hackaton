import { Router } from 'express';
import { requireAuth } from '../middleware/auth';

// ponytail: stub 501 → implementare in feat/api-companies
const nope = (_req: any, res: any) => res.status(501).json({ error: 'Non implementato: feat/api-companies' });

const r = Router();
r.post('/companies', requireAuth, nope);
r.get('/companies/me', requireAuth, nope);
export default r;
