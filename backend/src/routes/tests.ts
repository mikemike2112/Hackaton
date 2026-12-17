import { Router } from 'express';
import { requireAuth } from '../middleware/auth';

// ponytail: stub 501 → implementare in feat/api-tests
const nope = (_req: any, res: any) => res.status(501).json({ error: 'Non implementato: feat/api-tests' });

const r = Router();
r.get('/tests', requireAuth, nope);
r.post('/tests', requireAuth, nope);
export default r;
