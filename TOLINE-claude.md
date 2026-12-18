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

## 2026-12-18 – Fix review: candidati con account Supabase, claim via API
- **File**: backend/src/{index.js, middleware/auth.js, routes/attempts.js, routes/boosts.js}, frontend/src/{api/client.ts, pages/Player.tsx, pages/app/{AppLayout,Home}.tsx}, Dockerfile.production(.dockerignore), supabase/migrations/007_revoke_claim_rpc.sql.
- **Da aggiornare in LINEUP (coordinatore)**: i candidati ora HANNO un account Supabase Auth (+ tabella `candidate_profiles`, migrazione 006): contraddice LINEUP D5/D28/D32 ("candidato senza account"). La tabella API è cambiata: `/boosts?codes=`, `/jobs?codes=`, `/messages?codes=` e `/interview-requests` pubblico non sono più quelli reali (ora `/boosts`, `/jobs`, `/messages` usano la sessione; `/interview-requests` richiede auth). Chiedo di riallineare LINEUP.
- **Endpoint/middleware**: `optionalAuth` unico in middleware/auth.js (token assente/non valido/revocato → prosegue senza `req.user`, niente 401 su `/jobs` pubblico e su start); usato da boosts.js e attempts.js (copie rimosse). `requireAuth` ora valorizza anche `req.user.confirmed` e `req.user.amr`.
- `POST /attempts/:token/start`: collega l'account solo con body `link: true` + auth valida; il nome digitato resta (fallback: nome profilo). Prima sovrascriveva sempre → rischio dispositivo condiviso.
- `POST /attempts/:token/claim` (requireAuth): test consegnato, superato, `candidate_id` nullo → lo collega all'utente; idempotente se è già suo; 409 se di altri; 403 senza profilo candidato. Rate limit 20/min.
- `POST /candidates/claim` (requireAuth): sostituisce la RPC `claim_candidate_certificates` (stessi controlli: login OTP ≤15 min, email confermata, profilo esistente, solo tentativi superati con email uguale). Rate limit 20/min. Migrazione 007 revoca e cancella la RPC: **da eseguire sul DB dopo il deploy del backend**.
- **UI**: Player: checkbox "Collega il risultato al profilo di …" (default sì) con sessione candidato; a fine test "Aggiungi al mio profilo" o, senza sessione, token salvato in localStorage `pendingClaims` e collegato al login in /app (AppLayout). Home: il form login/registrazione sparisce solo con sessione aziendale, non su ogni errore.
- **Altro**: header di sicurezza ora su `server` (coprono anche la UI in produzione); `COPY backend/public` nel Dockerfile (pannello energia); corretti due testi con accenti corrotti.
- **Aperto**: migrazione 007 non eseguita; `/api/energy/panel` e flusso claim non provati in browser/Docker.

## 2026-12-18 – Domande con immagine, sample informatica, pulizia DB, bottone segnaposto
- **File**: shared/types.ts, backend/src/config/plans.js, backend/src/lib/validateTest.js, backend/src/lib/questions.js (commento), backend/src/routes/attempts.js (validValue), backend/src/routes/media.js, backend/src/routes/tests.js, backend/scripts/seed-code-test.js (nuovo), backend/package.json (`seed:code`), frontend/src/components/TestBuilder.tsx, frontend/src/pages/Player.tsx (blocco domanda), frontend/src/pages/Dashboard.tsx, frontend/src/components/app/ui.tsx, frontend/src/pages/app/Home.tsx (variabile inutilizzata).
- **Decisioni**:
  - Nuovi tipi `image_mc` (immagine + scelta multipla) e `image_tf` (immagine + vero/falso), con `media` obbligatorio. Ammessi in **tutti i piani**, Standard compreso (scelta dello sviluppatore: le immagini pesano poco). Punteggio e strip delle soluzioni invariati.
  - `POST /media` accetta anche JPG/PNG/WebP (max 5 MB) su tutti i piani; i video restano solo Platform. Niente SVG dagli utenti (rischio script se aperto dal bucket).
  - I media `catalog/*` sono ammessi nei test aziendali e nell'anteprima `/media/url` (prima solo la clip squat).
  - Sample: pacchetto di catalogo "Sviluppatore web – Trova l'errore nel codice" (6 domande con immagini SVG di codice generate dallo script), copiato in Demo Pixel Porto con la posizione "Sviluppatore web junior – debug". Già eseguito sul DB.
  - DB: eliminati test e posizioni di prova delle aziende `aaa` (Matematica / "PT sede Jesi") e `fwfw` ("tizio fotovoltaico"); le aziende restano.
  - JobCard: il bottone delle aziende segnaposto (`preview`) ha sfondo trasparente e bordo; i test disponibili restano blu.
- **Impatti**: `QuestionType` in shared/types.ts cambiato. LINEUP D35 e riga 56 ("Piano standard: solo mc e tf") da aggiornare: Standard = mc, tf, image_mc, image_tf.
- **Aperto**: docker-compose non lancia `seed:code` (va eseguito a mano: `npm run seed:code`).

## 2026-12-18 – Quiz interattivo (scene) dal design Figma "Quiz – Bartending Base"
- **File**: shared/types.ts (SceneQuestion, Answer.v string), backend/src/config/plans.js, backend/src/lib/validateTest.js, backend/src/lib/questions.js (isOpen), backend/src/routes/attempts.js (firma layer, validValue scene), backend/src/routes/tests.js (controllo media anche su layer), backend/src/config/demoCompanies.js (interactiveCompany, card in cima), backend/scripts/seed-interactive.js + assets/bar/*.png, backend/package.json (`seed:interactive`), frontend/src/pages/Player.tsx (Scene, OpenAnswer), frontend/src/components/app/ui.tsx (card senza foto), frontend/public/figma/quiz/*, backend/scripts/questions.test.js.
- **Decisioni**: nuovo tipo `scene` (tutti i piani): immagine della scena + livelli trasparenti (`layer` oggetti, `layer_hover` oggetto evidenziato) + `hotspot` in %. Passando sull'oggetto si accende, cliccandolo si apre la domanda. Con `options` è a scelta multipla e si corregge da sola; senza è a risposta aperta (testo ≤ 2000), fuori dal punteggio automatico. Azienda Demo Voro House (P.IVA 99000000013) con "Barista – quiz interattivo": card senza foto (lime, "Quiz interattivo"), prima nella lista.
- **Impatti**: tipo domanda nuovo in shared/types.ts; risposte `v` anche stringa.
- **Aperto**: il builder non crea scene (solo seed); le risposte aperte non si vedono ancora nella classifica del datore; da aggiornare LINEUP (tipi domanda).

## 2026-12-18 – Coordinatore: LINEUP e documenti allineati al codice
- **File**: LINEUP.md (D3, D5, D17, D32 aggiornate; nuove D37–D45; regole di validazione; struttura repo; contratto API; stato; punti aperti; flusso demo), docs/architettura.md (diagramma con /app, /azienda, /login admin, Storage immagini, SQLite energia; scelte chiave; sequenza quiz a scene; schemi DB), docs/pitch.md (Boost, quiz a scene, anti-copiatura, GDPR), DEMO.md, docs/checklist-team.md, docs/mockup/ (rigenerati).
- **Decisioni**: integrate in LINEUP le voci TOLINE approvate (profili candidato, login unificato, immagini, scene, un test per Boost, Boost obbligatorio, piani Standard/Pro, app candidato riorganizzata).
- **Aperto**: business plan e README usano ancora i nomi Standard / Platform / Platform + Pack (45 / 139 €), mentre l'app mostra Standard / Pro: da allineare (decisione business).

## 2026-12-18 – Numeri allineati al business plan
- **File**: docs/business-plan.pdf (nuovo, versione aggiornata fornita dallo sviluppatore), docs/business-plan.md (riscritto come trascrizione del PDF), README.md, docs/pitch.md, docs/brief-business-plan.md (segnato come superato), LINEUP.md (D43, punti aperti), frontend/src/lib/pricing.ts, frontend/src/pages/Home.tsx.
- **Decisioni**: il business plan PDF fa fede per tutti i numeri (Standard 49/79 €, Pro 59/99 €, annuale = 10 mensilità, su misura 299/399 €, aggiornamento 199/249 €, ricavi 34.128 → 140.660 → 295.696 €, fondi 103.000 €). Ads in app mostrati nella web app come "variabili a consumo" (tolto il minimo di 10 €/giorno, che non era nel business plan).
- **Aperto**: il PDF promette la correzione automatica delle risposte aperte con AI locale (Qwen); nell'MVP le risposte aperte sono escluse dal punteggio.
