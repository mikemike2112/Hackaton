import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

// ponytail: stub 501 → implementare in feat/api-companies
const nope = (_req, res) => res.status(501).json({ error: 'Non implementato: feat/api-companies' });

const r = Router();
r.post('/companies', requireAuth, nope);
r.get('/companies/me', requireAuth, nope);
export default r;
