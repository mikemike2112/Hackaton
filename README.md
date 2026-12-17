# CLAUDERS

Piattaforma green di selezione del personale: test interattivi a tempo (anche video), classifica e CO₂ per test.
Analisi completa in `CLAUDE.md`, decisioni, contratto API e assegnazioni in `LINEUP.md`.

## Requisiti
Node 24, npm, Docker Desktop (per l'ambiente condiviso), un progetto Supabase cloud.

## Setup locale (senza Docker)
1. `copy .env.example .env` e compila le chiavi.
2. (opzionale) `scripts/certs.ps1` per HTTPS locale con mkcert.
3. Applica dal SQL editor di Supabase, in ordine, i file in `supabase/migrations/` (001, 002, 003, ...).
   Poi carica il catalogo: `cd backend && npm run seed` (o `docker compose exec backend npm run seed`).
4. `cd backend && npm install && npm run dev` (porta 3001)
5. `cd frontend && npm install && npm run dev` (porta 5173; `VITE_USE_MOCKS=true` = nessun backend necessario)

## Ambiente condiviso Docker
Stesso ambiente di sviluppo per tutti (hot reload). Il DB è **un solo progetto Supabase cloud** condiviso: niente Postgres locale.

- **Requisiti**: Docker Desktop in esecuzione.
- **Primo avvio**: `scripts/dev.ps1` (crea `.env` da `.env.example` se manca, poi `docker compose up --build`).
- **`.env`**: le chiavi Supabase le passa il coordinatore su canale privato. Mai su git.
- **Da altri PC del laboratorio**: apri `http(s)://<ip-del-PC>:5173`. Nel `.env` di chi ospita aggiungi l'origine a `CORS_ORIGIN` (lista separata da virgole, es. `https://localhost:5173,http://192.168.1.20:5173`) e imposta `VITE_API_URL` con l'IP del PC.
- **Reset**: `scripts/reset.ps1` (`docker compose down -v`) dopo ogni modifica a un `package.json`, poi di nuovo `scripts/dev.ps1`.
- **Comandi utili**:
  - `docker compose logs -f backend`
  - `docker compose exec backend sh`
  - `docker compose exec backend npm install <pkg>` (aggiorna `package-lock.json` nel bind mount; idem per `frontend`)
- Nel container: `/app/backend`, `/app/frontend`, `/app/shared`; i `node_modules` stanno in volumi Docker, non quelli di Windows.

## Demo
Account, link dei pannelli, cosa provare e copione: **`DEMO.md`**.
- `docker compose --profile demo up` avvia anche il servizio `seed` (catalogo + dati demo, idempotente): riporta la demo allo stato iniziale e poi termina. Il semplice `docker compose up` NON lo avvia.
- Account demo creati solo se `DEMO_PASSWORD` è nel `.env`.
- Test automatico del flusso demo: `docker compose exec backend npm run e2e -- --runs 3`.
- Documenti: `docs/architettura.md`, `docs/business-plan.md`, `docs/pitch.md`, screenshot in `docs/mockup/`.

## Branch
- Si parte da `main`; un branch per compito (`feat/...`) come in `LINEUP.md`.
- Merge request piccole, rebase su `main` ogni 2-3 ore.
- Non modificare `supabase/migrations/` o `shared/types.ts` senza avvisare gli altri.
