import { Router } from 'express';
import { requireAuth } from '../middleware/auth';

// ponytail: stub 501 → implementare in feat/api-tests
const nope = (_req: any, res: any) => res.status(501).json({ error: 'Non implementato: feat/api-tests' });

const r = Router();
r.get('/positions', requireAuth, nope);
r.post('/positions', requireAuth, nope);
r.post('/positions/:id/invites', requireAuth, nope);
r.get('/positions/:id/results', requireAuth, nope);
export default r;
