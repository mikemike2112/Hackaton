import { resolve } from 'node:path';
import { Router } from 'express';
import { getEnergyState, historyFilled, setCloud } from '../lib/energy.js';

// Pubblici: dati simulati, nessun dato aziendale (D27). Il pannello di prova è su /energy/panel.
const r = Router();
r.get('/energy', (_req, res) => res.json(getEnergyState()));
r.get('/energy/history', (req, res) => res.json(historyFilled(req.query.hours)));
r.post('/energy/cloud', (req, res) => {
  if (typeof req.body?.on !== 'boolean') return res.status(400).json({ error: 'on deve essere boolean' });
  setCloud(req.body.on);
  res.json(getEnergyState());
});
r.get('/energy/panel', (_req, res) => res.sendFile(resolve(process.cwd(), 'public/energy-panel.html')));
export default r;
