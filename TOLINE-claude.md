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
