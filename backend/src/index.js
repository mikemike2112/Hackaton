import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { resolve } from 'node:path';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { rateLimit } from './lib/rateLimit.js';
import { requireAuth } from './middleware/auth.js';

// .env in root repo (cwd = backend/). In Docker le variabili arrivano da env_file.
dotenv.config({ path: resolve(process.cwd(), '../.env') });

const { default: admin } = await import('./routes/admin.js');
const { default: attempts } = await import('./routes/attempts.js');
const { default: catalog } = await import('./routes/catalog.js');
const { default: certificates } = await import('./routes/certificates.js');
const { default: companies } = await import('./routes/companies.js');
const { default: boosts } = await import('./routes/boosts.js');
const { default: energy } = await import('./routes/energy.js');
const { startCollector } = await import('./lib/energy.js');
const { default: media } = await import('./routes/media.js');
const { default: positions } = await import('./routes/positions.js');
const { default: tests } = await import('./routes/tests.js');

const server = express();
const app = express();
// Header di sicurezza minimi, su server così coprono sia UI che API. ponytail: niente CSP/HSTS → helmet quando si va in produzione con HTTPS
server.use((_req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
  next();
});
if (process.env.WEB_ROOT) {
  const root = resolve(process.env.WEB_ROOT);
  if (process.env.TRUST_PROXY_HOPS) server.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
  server.use('/api', app, (_req, res) => res.status(404).json({error:'API non trovata'}));
  server.use(express.static(root));
  server.get('*', (_req, res) => res.sendFile(resolve(root, 'index.html')));
} else {
  server.use(app);
}
// Pentest M2: il codice certificato è corto (3 byte) → niente forza bruta sull'endpoint pubblico
app.use('/certificates', rateLimit(30, 60_000));
// Limite richieste per annunci e area candidato.
app.use(['/boosts', '/jobs', '/messages', '/interview-requests'], rateLimit(60, 60_000));
// Pentest M1: la nuvola cambia lo stato energia di tutti → solo utenti autenticati (GET resta pubblico)
app.post(['/jobs/:id/apply', '/jobs/:id/demo'], rateLimit(10, 60_000));
// Collegamento profilo: il token/codice è la credenziale → limite anti forza bruta
app.post(['/attempts/:token/claim', '/candidates/claim'], rateLimit(20, 60_000));
app.post('/energy/cloud', rateLimit(20, 60_000), requireAuth);
app.use(express.json());
// CORS_ORIGIN: lista separata da virgole
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',').map((s) => s.trim()) }));

app.get('/health', (_req, res) => res.json({ ok: true }));
for (const r of [companies, tests, catalog, positions, admin, attempts, certificates, boosts, energy, media]) app.use(r);

// Errori dei parser (JSON malformato, file troppo grande): sempre JSON, mai la pagina HTML di Express
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'File troppo grande (massimo 50 MB)' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON non valido' });
  console.error('[api]', err);
  res.status(500).json({ error: 'Errore interno' });
});

startCollector();

const port = Number(process.env.PORT) || 3001;
const { TLS_CERT, TLS_KEY } = process.env;
const cert = TLS_CERT && resolve(process.cwd(), TLS_CERT);
const key = TLS_KEY && resolve(process.cwd(), TLS_KEY);

if (cert && key && existsSync(cert) && existsSync(key)) {
  https.createServer({ cert: readFileSync(cert), key: readFileSync(key) }, server).listen(port, () =>
    console.log(`API HTTPS su https://localhost:${port}`));
} else {
  console.warn('[tls] certificati assenti: avvio in HTTP (vedi scripts/certs.ps1)');
  http.createServer(server).listen(port, () => console.log(`API HTTP su http://localhost:${port}`));
}
