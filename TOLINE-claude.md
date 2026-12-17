# TOLINE – claude

## 2026-12-17 – Commit iniziale (scaffold)
- **File**: tutta la struttura iniziale (vedi `LINEUP.md` § Struttura repo).
- **Decisioni**: Express (non Fastify) per il backend; un solo `.env` in root; frontend con mock attivabili (`VITE_USE_MOCKS`) per lavorare senza backend.
- **Impatti**: contratto API e `shared/types.ts` sono la base per tutti i branch.
- **Aperto**: progetto Supabase da creare e migrazione da applicare; protezione di `main` su GitLab; nomi degli sviluppatori in `LINEUP.md`.

## 2026-12-17 – Conversione backend TypeScript → JavaScript
- **File**: `backend/src/**` (`.ts` → `.js`, ESM), `backend/package.json` (+lock), `backend/tsconfig.json` rimosso, `LINEUP.md` (D2 e struttura repo).
- **Decisioni**: backend in Node.js JavaScript (ESM, import relativi con `.js`), niente tsx/typescript; `dev` = `node --watch`, `dev:docker` = nodemon -L. Motivo: richiesta del team (backend in Node.js JavaScript).
- **Impatti**: `shared/types.ts` resta solo per il frontend e come documentazione del contratto API; nessun cambio di API, schema DB o variabili d'ambiente.
- **Aperto**: nulla.

## 2026-12-17 – API aziende (feat/api-companies)
- **File**: `backend/src/routes/companies.js`, `backend/src/routes/admin.js`, `backend/src/middleware/company.js` (nuovo).
- **Decisioni**: le aziende `rejected` vengono comunque salvate (traccia ESG e anti-retry: 1 account = 1 azienda, P.IVA unica); `requireActiveCompany` condiviso, da riusare in `feat/api-tests`; validazione input a mano (niente librerie).
- **Impatti**: nuovo middleware `requireActiveCompany` (dopo `requireAuth`, valorizza `req.company`). Admin = `app_metadata.role = 'admin'`, assegnabile via SQL: `update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = '<email>';`
- **Aperto**: P.IVA validata solo come 11 cifre, senza cifra di controllo.

## 2026-12-17 – API test, catalogo, posizioni (feat/api-tests)
- **File**: `backend/src/lib/validateTest.js` (nuovo), `backend/src/routes/tests.js`, `catalog.js`, `positions.js`.
- **Decisioni**: catalogo in `GET /tests` senza soluzioni (D19); gating del piano = 403, validazione = 400; posizioni solo su test propri (catalogo → 400 "acquistalo prima", test altrui → 404); token invito 24 byte `base64url`; `results` senza `token` né `answers`.
- **Impatti**: nuovo `lib/validateTest.js` (`validateTest`, `normalizeTest`, `disallowedTypes`); formato link inviti `PUBLIC_APP_URL/t/<token>`.
- **Aperto**: un secondo acquisto dello stesso test crea una seconda copia; seed del catalogo mancante.

## 2026-12-17 – API tentativi (feat/api-attempts)
- **File**: `backend/src/routes/attempts.js`, `shared/types.ts`, `frontend/src/mocks/candidate-test.json`, `.env.example`.
- **Decisioni**: scritture risposte/tab-switch via RPC atomiche (migrazione 003); `submit` accettato anche dopo la deadline (`submitted_at = min(now, deadline)`); chiusura automatica del tentativo scaduto al `GET`; media = signed URL da Storage (bucket `media`) oppure URL http(s) diretto lasciato invariato; `energy_wh` = durata × `SESSION_POWER_W`, `co2_g` = 0 se ultima lettura SOLAR/ECO, altrimenti rete (`GRID_CO2_G_PER_KWH`; nessuna lettura → rete); `answers` incluso in `CandidateTest`.
- **Impatti**: migrazione `003_attempts.sql` da applicare; `shared/types.ts` cambiato (`CandidateTest.answers`) → avvisare Devis e Lorenzo; nuova env `SESSION_POWER_W`.
- **Aperto**: nulla.

## 2026-12-17 – Certificati di competenza (feat/certificates)
- **File**: `supabase/migrations/004_certificates.sql`, `supabase/seed_demo.sql`, `backend/src/routes/certificates.js` (nuovo), `attempts.js`, `positions.js`, `index.js`, `shared/types.ts`, `frontend/src/pages/Certificate.tsx` + `certificate.css`, `App.tsx`, `api/client.ts`, mock (`certificate.json`, `candidate-test.json`, `results.json`), `LINEUP.md` (D24, eccezione approvata dal coordinatore).
- **Decisioni**: D24 – chi supera (score ≥ pass_score) riceve il codice `CLD-AAAA-XXXXXX` (generato alla consegna, retry su collisione unique); `GET /certificates/:code` pubblico, 404 se non superato; sul certificato il punteggio in %; il candidato vede solo `passed` e `cert_code`, mai il numero.
- **Impatti**: `POST start` richiede `{ name }` al primo avvio (400 altrimenti) → Lorenzo deve aggiungere il campo nome nell'intro e il link `/cert/:code` a fine test (se `passed`); `shared/types.ts` cambiato (`SubmitResult`, `Certificate`, `CandidateTest.passed/cert_code`, `ResultRow.cert_code/candidate_name`); `startAttempt(token, name)` nel client; migrazione 004 e `seed_demo.sql` da applicare su Supabase.
- **Aperto**: Player.tsx non toccato (placeholder).

## 2026-12-17 – Fix ultrareview MR !3/!5 (review/mr3-mr5)
- **File**: `frontend/src/pages/Player.tsx`, `frontend/src/api/client.ts`, `frontend/src/lib/format.ts` (nuovo), `frontend/src/components/PositionCard.tsx`, `backend/src/routes/attempts.js`, `shared/types.ts`, `frontend/src/mocks/candidate-test.json`.
- **Decisioni**: timeout 15 s su ogni fetch del client (`AbortSignal.timeout`); la consegna manuale aspetta i salvataggi al massimo fino alla deadline, poi consegna comunque; `Video` ritenta quando il `src` cambia (signed URL nuovo); offset orologio ricalcolato a ogni `GET /attempts/:token` dal nuovo campo `now`; domande e opzioni mescolate in modo deterministico (seed = token, `v` = indice originale); `save` salta gli id già in coda; `mmss` unico in `lib/format.ts` (formato `mm:ss`, anche in classifica).
- **Impatti**: `CandidateTest.now` (nuovo campo in `shared/types.ts` e nel GET) → avvisare Lorenzo e Devis; la classifica mostra ora la durata come `09:59`.
- **Aperto**: in `start()` un test già avviato da un altro browser usa ancora `started_at` per l'offset (raro: il GET successivo lo corregge al refresh).

## 2026-12-17 – Boost, colloqui, energia su DB locale (backend)
- **File**: `backend/src/routes/boosts.js` (nuovo), `positions.js`, `catalog.js`, `index.js`, `routes/energy.js`, `lib/energy.js`, `lib/energyStore.js` (nuovo), `scripts/seed-demo.js`, `scripts/e2e.js`, `docker-compose.yml`, `.env.example`, `.gitignore`, `DEMO.md`, `README.md`.
- **Decisioni**: identità del candidato = codici certificato (`?codes=`, max 20, formato `CLD-AAAA-XXXXXX`); boost valido = tentativo consegnato con score ≥ pass_score; `boost_id = test.source_id ?? test.id`; energia in SQLite (`node:sqlite`, nessuna dipendenza) in `ENERGY_DB_PATH`, collector ogni 30 s dall'avvio, pulizia >30 giorni ogni ora, `solar_share_pct` dalle letture reali (fallback alla formula); `requestsOf()` in `positions.js` costruisce `InterviewRequest[]` (riusata da boosts.js); seed demo con aziende "Demo …" fittizie e sotto `profiles: ["demo"]`.
- **Impatti**: migrazione `005_boosts.sql` da applicare su Supabase (prima del seed e dell'API nuova); nuova env `ENERGY_DB_PATH` (volume `energy_data` in Docker); nuovi endpoint `GET /boosts`, `GET /jobs`, `POST /interview-requests`, `PATCH /interview-requests/:id`, `GET /messages`, `GET /positions/:id/requests`, `GET /energy/history`; `POST /positions` accetta `accepted_boosts`, `requirements`, `city`; `docker compose up` non esegue più il seed (serve `--profile demo`); richiede Node con `node:sqlite` (24).
- **Aperto**: e2e non eseguito (migrazione non applicata); `node:sqlite` è sperimentale (warning a runtime); non c'è rate limit sugli endpoint pubblici.

## 2026-12-17 – Frontend: landing, app candidato (Boosts), Player Figma, dashboard (feat/landing-app)
- **File**: `frontend/index.html` (font Archivo), `src/index.css` (token tema, classi `.display*`, `.wallpaper`), `src/lib/wallet.ts` (nuovo), `src/api/client.ts` (+getBoosts/getJobs/requestInterview/getMessages/getPositionRequests/setRequestStatus/getEnergyHistory; createPosition con accepted_boosts/requirements/city), mock `boosts|jobs|messages|requests.json`, `src/App.tsx`, `src/pages/Home.tsx` (landing), `src/pages/app/*` (AppLayout, Home, Colloqui, Boosts, Messaggi, Profilo, ApplySheet, CodeForm), `src/components/app/{ui,TabBar}.tsx`, `src/pages/Player.tsx` (solo restyle + mascotte + addCode; logica invariata), `src/pages/Dashboard.tsx`, `src/components/PositionCard.tsx`.
- **Decisioni**: identità candidato = codici in localStorage `boosts:codes` (+ `candidate:email`); aggiunta manuale codice validata via `GET /boosts`; `GET /jobs` chiamato anche con codici vuoti (le posizioni restano visibili, non candidabili) — backend deve accettare `codes=` vuoto; "Da ottenere" derivato dai `accepted_boosts` degli annunci; font web Archivo al posto di SF Pro Expanded.
- **Impatti**: nessuno su backend/shared. Il frontend si aspetta gli endpoint come in `shared/types.ts`.
- **Aperto**: non provato nel browser (solo tsc/vite/oxlint); icone nav-*-on e contrasto da verificare a occhio; Dashboard solo ritoccata, non ristilizzata; messaggi non in tempo reale.

## 2026-12-17 – Merge feat/landing-app con le correzioni del pentest (main)
- **File**: `backend/src/index.js`, `backend/src/routes/boosts.js`.
- **Decisioni**: i nuovi endpoint pubblici `/boosts`, `/jobs`, `/messages`, `/interview-requests` accettano codici certificato → stesso rischio di M2: rate limit 60/min per IP (condiviso, `lib/rateLimit.js` di Devis) e massimo 10 codici per richiesta.
- **Verifiche**: 61ª richiesta → 429; header di sicurezza presenti; `POST /energy/cloud` senza login → 401; `npm run check` ok.
- **Impatti**: nessuno su schema o tipi. La nuvola dalla dashboard funziona perché il client manda già il JWT.
- **Aperto**: codice certificato più lungo in produzione (come segnalato nel pentest).

## 2026-12-17 – Giro candidato completo (branch feat/giro-candidato)
- **File**: backend/src/routes/boosts.js, backend/src/index.js, frontend/src/api/client.ts, lib/wallet.ts, pages/Player.tsx, pages/app/{Home,Colloqui,ApplySheet,Profilo}.tsx, components/app/ui.tsx (JobCard).
- **Cosa**: registrazione candidato senza account (nome + email in localStorage) → "Fai il test" su qualsiasi annuncio → `POST /jobs/:id/apply` crea la riga `attempts` (come un invito) e torna il token → player `/t/:token` col nome precompilato → se passa, il Boost entra nel portafoglio → "Candidati alle aziende che lo accettano" → richiesta di colloquio (flusso esistente).
- **Decisioni**: un tentativo per email+posizione (409, il token non si restituisce: chi conosce l'email non ruba il test; il token resta nel dispositivo in `candidate:tests`); scadenza 72 h; rate limit 10/min per IP su apply oltre ai 60/min di /jobs. Nessuna modifica lato azienda: il tentativo compare già nella classifica della posizione.
- **Impatti**: nuovo endpoint pubblico `POST /jobs/:id/apply {name,email}` → `{token}`. Nessun cambio di schema.
- **Verificato**: giro via API (apply 201, ripetizione 409, test superato, Boost accettato da un'altra azienda, richiesta 201, riga nella classifica); righe di prova cancellate. tsc, lint, vite build ok. UI non verificata nel browser (estensione Chrome non collegata).
- **Aperto**: nel DB ci sono aziende `e2e-flow-…` attive rimaste dai test e2e, visibili negli annunci pubblici.

## 2026-12-18 – Player senza 3-2-1, "Accedi" candidato
- **File**: frontend/src/pages/Player.tsx, pages/app/{Home,AppLayout}.tsx, api/client.ts, backend/src/routes/boosts.js, backend/src/index.js.
- **Cosa**: tolto il conto alla rovescia 3-2-1 prima del test. Card candidato con schede Registrati / Accedi.
- **Accedi**: nessuna password (il candidato non ha account): `POST /candidates/login {email, code}` verifica che il certificato superato appartenga a quell'email (email del tentativo, o di una richiesta di colloquio fatta con quel codice) e torna nome + tutti i codici superati con quell'email (max 10). Errore unico 401 "Email o codice non corretti" (non rivela cosa esiste). Rate limit 10/min.
- **Verificato**: API (ok, email sbagliata 401, codice inesistente 401, input non valido 401) e UI con Playwright (Accedi → profilo e Boost ripristinati).
- **Limite**: chi non ha ancora un Boost non può "accedere"; si registra di nuovo (nome + email).
