import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

// ponytail: stub 501 → implementare in feat/energy
const nope = (_req, res) => res.status(501).json({ error: 'Non implementato: feat/energy' });

const r = Router();
r.get('/energy', requireAuth, nope);
r.post('/energy/cloud', requireAuth, nope);
export default r;
