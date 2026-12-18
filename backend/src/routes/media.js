import { randomUUID } from 'node:crypto';
import express, { Router } from 'express';
import { PLANS } from '../config/plans.js';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

// Video e immagini delle domande: il datore carica il file, il backend lo mette nel bucket privato `media`
// sotto la cartella dell'azienda. Al candidato arriva solo un signed URL a scadenza (attempts.js).
const VIDEO = { 'video/webm': 'webm', 'video/mp4': 'mp4' };
// niente SVG: aperto direttamente dal bucket potrebbe eseguire script
const IMAGE = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const TYPES = { ...VIDEO, ...IMAGE };
export const MAX_MB = 50; // limite del piano gratuito di Supabase Storage
export const MAX_IMAGE_MB = 5;

const r = Router();

r.post('/media', requireAuth, requireActiveCompany,
  express.raw({ type: Object.keys(TYPES), limit: `${MAX_MB}mb` }),
  async (req, res) => {
    const type = req.headers['content-type'];
    const ext = TYPES[type];
    if (!ext) return res.status(415).json({ error: 'Formato non supportato: carica un video WebM/MP4 o un\'immagine JPG/PNG/WebP' });
    if (VIDEO[type] && !PLANS[req.company.plan].video) return res.status(403).json({ error: `Il piano ${req.company.plan} non ammette domande video` });
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'File vuoto' });
    if (IMAGE[type] && req.body.length > MAX_IMAGE_MB * 1024 * 1024) return res.status(413).json({ error: `L'immagine supera ${MAX_IMAGE_MB} MB` });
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

// Anteprima dei media già caricati (test esistenti): file della propria cartella e media del catalogo.
r.get('/media/url', requireAuth, async (req, res) => {
  const path = String(req.query.path ?? '');
  if ((!path.startsWith('catalog/') && !path.startsWith(`${req.user.id}/`)) || path.includes('..')) return res.status(404).json({ error: 'Media non trovato' });
  const { data, error } = await supabase().storage.from('media').createSignedUrl(path, 7200);
  if (error || !data?.signedUrl) return res.status(404).json({ error: 'Media non trovato' });
  res.json({ url: data.signedUrl });
});

export default r;
