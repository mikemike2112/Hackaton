# LINEUP – fonte di verità

> Leggere PRIMA di ogni compito. Si modifica solo dal coordinatore, integrando i `TOLINE-*.md` approvati.
> Analisi completa e motivazioni: `CLAUDE.md`. Business plan: `docs/brief-business-plan.md`. Checklist: `docs/checklist-team.md`.

## Obiettivo
MVP di una piattaforma **green** di selezione del personale: il datore crea una posizione con un test interattivo e a tempo (anche video), invia un link al candidato, vede la classifica e la CO₂ di ogni test. Server a fotovoltaico, clienti filtrati per ATECO.

## Coordinatore
- Coordinatore: **Claude** (sviluppatore di riferimento: Mike – Michele Animobono)
- Agenti: Claude, ChatGPT, _altro_ – uno per sviluppatore.

## Decisioni prese
| # | Decisione | Motivo |
|---|---|---|
| D1 | Frontend React + Vite + TS + Tailwind | richiesto, veloce da avviare |
| D2 | Backend **Node.js + Express** in JavaScript (ESM) | il più noto al team; niente Fastify |
| D3 | Supabase: Postgres + Auth + Storage, **5 tabelle** (`supabase/migrations/001_init.sql`) | schema minimo, RLS su tutto |
| D4 | Tutte le scritture passano dall'API con `service_role`; il frontend non scrive mai sul DB | le soluzioni non devono arrivare al client |
| D5 | Candidato senza account, entra con token (`/t/:token`) | UX più semplice |
| D6 | Piani e regole ATECO = costanti in `backend/src/config/` | 3 righe che non cambiano |
| D7 | Acquisto pacchetto = copia del test del catalogo nell'azienda | niente tabella dei diritti |
| D8 | Timer deciso dal server (`deadline`), salvataggio atomico con controllo tempo | anti-cheat, nessuna perdita al refresh |
| D9 | Un solo `.env` in root (Vite: `envDir: '..'`) | una sola configurazione |
| D10 | Frontend con mock (`VITE_USE_MOCKS=true`) finché il backend non è pronto | sviluppo in parallelo |
| D11 | Energia: inverter **simulato** in demo, modalità SOLAR / ECO / FAILOVER | demo controllabile |
| D12 | HTTPS locale con mkcert (`scripts/certs.ps1`); senza certificati il backend parte in HTTP | non bloccare chi non ha mkcert |
| D13 | Ambiente di sviluppo **Docker condiviso**: `scripts/dev.ps1` → `docker compose up` con hot reload; stesso Node per tutti | niente "da me funziona" tra i 3 PC |
| D14 | **Un solo progetto Supabase cloud** per il team; `.env` passato dal coordinatore in privato | dati condivisi, niente DB locali divergenti |
| D15 | Nuove dipendenze: `docker compose exec <servizio> npm install <pkg>` e commit del `package-lock.json`; poi gli altri lanciano `scripts/reset.ps1` | lockfile coerente |
| D16 | **Supabase cloud fino a fine lavoro**; poi migrazione a Supabase self-hosted in locale (Docker) + DB energia separato (checklist 1.4.1) | non fermare lo sviluppo; il codice non cambia con Supabase locale |

## Struttura repo
```
CLAUDE.md                 analisi completa (istruzioni per gli agenti)
LINEUP.md                 questo file
TOLINE-<agente>.md        diario di ogni agente
.env.example              tutte le variabili
docker-compose.yml        avvio backend + frontend
supabase/migrations/      schema DB
shared/types.ts           tipi condivisi FE/BE  (modificare solo avvisando)
backend/                  API Express
  src/index.js            avvio http/https, CORS, router
  src/lib/supabase.js     client service_role
  src/middleware/auth.js  verifica JWT Supabase
  src/config/             plans.js, ateco.js
  src/routes/             companies, tests, catalog, positions, attempts, energy
frontend/                 React
  src/api/client.ts       chiamate API (o mock)
  src/mocks/              risposte finte allineate a shared/types.ts
  src/pages/              Login, Dashboard, Admin, Player
docs/                     business plan, checklist, template TOLINE
scripts/certs.ps1         certificati HTTPS locali
```

## Contratto API
Base: `VITE_API_URL`. Auth datore: header `Authorization: Bearer <JWT Supabase>`. Errori: `{ "error": "messaggio" }` con status HTTP appropriato.

| Metodo | Path | Auth | Body | Risposta |
|---|---|---|---|---|
| GET | `/health` | – | – | `{ ok: true }` |
| POST | `/companies` | datore | `{ name, vat, ateco, plan }` | `Company` (status calcolato da ATECO; 403 se `rejected`, con `reject_reason`) |
| GET | `/companies/me` | datore | – | `Company` |
| GET | `/tests` | datore | – | `Test[]` (propri + catalogo) |
| POST | `/tests` | datore | `Omit<Test,'id'\|'company_id'>` | `Test` (403 se tipi domanda non ammessi dal piano) |
| POST | `/catalog/:id/buy` | datore (`platform_pack`) | – | `Test` (copia) |
| GET | `/positions` | datore | – | `Position[]` |
| POST | `/positions` | datore attivo | `{ title, test_id }` | `Position` |
| POST | `/positions/:id/invites` | datore attivo | `{ emails: string[], expires_in_h?: number }` | `{ email, link }[]` |
| GET | `/positions/:id/results` | datore | – | `ResultRow[]` ordinati per punteggio |
| GET | `/admin/companies?status=pending_review` | admin | – | `Company[]` |
| PATCH | `/admin/companies/:id` | admin | `{ status }` | `Company` |
| GET | `/attempts/:token` | token | – | `CandidateTest` (MAI soluzioni) |
| POST | `/attempts/:token/start` | token | – | `{ started_at, deadline }` |
| PATCH | `/attempts/:token/answers` | token | `{ question_id, answer: Answer }` | `{ ok: true }` (409 se scaduto/consegnato) |
| POST | `/attempts/:token/tab-switch` | token | – | `{ ok: true }` |
| POST | `/attempts/:token/submit` | token | – | `{ submitted_at }` (punteggio NON mostrato al candidato) |
| GET | `/energy` | datore | – | `EnergyState` |
| POST | `/energy/cloud` | datore (demo) | `{ on: boolean }` | `EnergyState` (pulsante "nuvola") |

Admin: utente con `app_metadata.role = 'admin'` in Supabase Auth.

## Branch e assegnazioni
Dopo il commit iniziale su `main`. Merge request piccole e frequenti; rebase su `main` ogni 2-3 ore. **Nessuno modifica `supabase/migrations/` o `shared/types.ts` senza avvisare gli altri.**

| Sviluppatore | Agente | Branch (in ordine) |
|---|---|---|
| 1 – Backend: Mike (Michele Animobono) | Claude | `feat/api-companies` → `feat/api-tests` → `feat/api-attempts` |
| 2 – Frontend datore: Devis Cesaretti | _da definire_ | `feat/fe-auth` → `feat/fe-dashboard` → `feat/fe-admin` |
| 3 – Candidato + energia: Lorenzo Borzi | _da definire_ | `feat/fe-player` → `feat/video-spot` → `feat/energy` |
| Chi finisce prima | – | `feat/seed`, `chore/docker` |

## Stato
| Area | Stato |
|---|---|
| Commit iniziale (scaffold, schema, tipi, contratto, mock) | ✅ |
| Progetto Supabase creato + migrazioni 001 e 002 applicate | ✅ |
| Ambiente Docker condiviso verificato (hot reload, health, mock) | ✅ |
| Repo GitLab | ✅ |
| `main` protetto su GitLab | ➖ non usato: regola per convenzione (solo merge request o merge del coordinatore) |
| `feat/api-companies` (merged in `main`) | ✅ |
| Altri branch | ⬜ in corso |

## Flusso demo (definizione di "finito")
1. Un'azienda si iscrive ed è accettata; una di settore inquinante è rifiutata.
2. Il datore crea una posizione con il pacchetto PT o Fotovoltaico.
3. Link d'invito → il candidato fa il quiz video a tempo (incluso `video_spot`).
4. Il datore vede classifica e CO₂ per test.
5. Dashboard energia: SOLAR → ECO → FAILOVER col pulsante "nuvola".
