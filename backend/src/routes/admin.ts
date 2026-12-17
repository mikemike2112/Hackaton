import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth';

// ponytail: stub 501 → implementare in feat/api-companies
const nope = (_req: any, res: any) => res.status(501).json({ error: 'Non implementato: feat/api-companies' });

const r = Router();
r.get('/admin/companies', requireAuth, requireAdmin, nope);
r.patch('/admin/companies/:id', requireAuth, requireAdmin, nope);
export default r;
