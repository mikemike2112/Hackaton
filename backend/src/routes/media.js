import { randomUUID } from 'node:crypto';
import express, { Router } from 'express';
import { PLANS } from '../config/plans.js';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

// Video delle domande: il datore carica il file, il backend lo mette nel bucket privato `media`
// sotto la cartella dell'azienda. Al candidato arriva solo un signed URL a scadenza (attempts.js).
const TYPES = { 'video/webm': 'webm', 'video/mp4': 'mp4' };
export const MAX_MB = 50; // limite del piano gratuito di Supabase Storage

const r = Router();

r.post('/media', requireAuth, requireActiveCompany,
  express.raw({ type: Object.keys(TYPES), limit: `${MAX_MB}mb` }),
  async (req, res) => {
    if (!PLANS[req.company.plan].video) return res.status(403).json({ error: `Il piano ${req.company.plan} non ammette domande video` });
    const ext = TYPES[req.headers['content-type']];
    if (!ext) return res.status(415).json({ error: 'Formato non supportato: carica un video WebM o MP4' });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'File vuoto' });
    const path = `${req.company.id}/${randomUUID()}.${ext}`;
    const db = supabase().storage.from('media');
    const { error } = await db.upload(path, req.body, { contentType: req.headers['content-type'] });
    if (error) {
      console.error('[media] upload', error);
      return res.status(500).json({ error: 'Caricamento non riuscito' });
    }
    // anteprima per il builder (scade dopo 2 ore)
    const { data } = await db.createSignedUrl(path, 7200);
    res.status(201).json({ path, url: data?.signedUrl ?? null });
  });

// Anteprima dei video già caricati (test esistenti): solo file della propria cartella.
r.get('/media/url', requireAuth, async (req, res) => {
  const path = String(req.query.path ?? '');
  if (!path.startsWith(`${req.user.id}/`) || path.includes('..')) return res.status(404).json({ error: 'Video non trovato' });
  const { data, error } = await supabase().storage.from('media').createSignedUrl(path, 7200);
  if (error || !data?.signedUrl) return res.status(404).json({ error: 'Video non trovato' });
  res.json({ url: data.signedUrl });
});

export default r;
