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
const { default: positions } = await import('./routes/positions.js');
const { default: tests } = await import('./routes/tests.js');

const app = express();
// Header di sicurezza minimi. ponytail: niente CSP/HSTS → helmet quando si va in produzione con HTTPS
app.use((_req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
  next();
});
// Pentest M2: il codice certificato è corto (3 byte) → niente forza bruta sull'endpoint pubblico
app.use('/certificates', rateLimit(30, 60_000));
// Come M2: Boost/colloqui/messaggi sono pubblici e accettano codici certificato → stesso freno alla forza bruta
app.use(['/boosts', '/jobs', '/messages', '/interview-requests'], rateLimit(60, 60_000));
// Pentest M1: la nuvola cambia lo stato energia di tutti → solo utenti autenticati (GET resta pubblico)
app.post('/jobs/:id/apply', rateLimit(10, 60_000)); // crea righe in attempts: freno più stretto
app.post('/energy/cloud', rateLimit(20, 60_000), requireAuth);
app.use(express.json());
// CORS_ORIGIN: lista separata da virgole
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',').map((s) => s.trim()) }));

app.get('/health', (_req, res) => res.json({ ok: true }));
for (const r of [companies, tests, catalog, positions, admin, attempts, certificates, boosts, energy]) app.use(r);

startCollector();

const port = Number(process.env.PORT) || 3001;
const { TLS_CERT, TLS_KEY } = process.env;
const cert = TLS_CERT && resolve(process.cwd(), TLS_CERT);
const key = TLS_KEY && resolve(process.cwd(), TLS_KEY);

if (cert && key && existsSync(cert) && existsSync(key)) {
  https.createServer({ cert: readFileSync(cert), key: readFileSync(key) }, app).listen(port, () =>
    console.log(`API HTTPS su https://localhost:${port}`));
} else {
  console.warn('[tls] certificati assenti: avvio in HTTP (vedi scripts/certs.ps1)');
  http.createServer(app).listen(port, () => console.log(`API HTTP su http://localhost:${port}`));
}
