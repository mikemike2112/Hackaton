# LINEUP – fonte di verità

> Leggere PRIMA di ogni compito. Si modifica solo dal coordinatore, integrando i `TOLINE-*.md` approvati.
> Analisi completa e motivazioni: `CLAUDE.md`. Business plan: `docs/brief-business-plan.md`. Checklist: `docs/checklist-team.md`.

## Obiettivo
MVP di una piattaforma **green** di selezione del personale: il datore crea una posizione con un test interattivo e a tempo (scelta multipla, vero/falso, immagini, video "ferma sull'errore", **scene esplorabili**), il candidato lo svolge e, se lo supera, ottiene un **Boost** riutilizzabile per chiedere colloqui ad altre aziende. Il datore vede classifica e CO₂ di ogni test. Server a fotovoltaico, clienti filtrati per ATECO.

## Coordinatore
- Coordinatore: **Claude** (sviluppatore di riferimento: Mike – Michele Animobono)
- Agenti: Claude, ChatGPT, _altro_ – uno per sviluppatore.

## Decisioni prese
| # | Decisione | Motivo |
|---|---|---|
| D1 | Frontend React + Vite + TS + Tailwind | richiesto, veloce da avviare |
| D2 | Backend **Node.js + Express** in JavaScript (ESM) | il più noto al team; niente Fastify |
| D3 | Supabase: Postgres + Auth + Storage, partito da **5 tabelle** (`001_init.sql` + `002_grants.sql`). **Oggi 7 tabelle** (companies, tests, positions, attempts, interview_requests, messages, candidate_profiles), migrazioni 001–007; le letture energia stanno in SQLite (D27). Schemi: `docs/schema-er.png`, `docs/schema-logico.png` | schema minimo, RLS su tutto |
| D4 | Tutte le scritture passano dall'API con `service_role`; il frontend non scrive mai sul DB | le soluzioni non devono arrivare al client |
| D5 | ~~Candidato senza account~~ → superata da **D37**: i link d'invito `/t/:token` funzionano ancora senza account, ma Boost e colloqui richiedono il profilo candidato | UX più semplice |
| D6 | Piani e regole ATECO = costanti in `backend/src/config/` | 3 righe che non cambiano |
| D7 | Acquisto pacchetto = copia del test del catalogo nell'azienda | niente tabella dei diritti |
| D8 | Timer deciso dal server (`deadline`), salvataggio atomico con controllo tempo | anti-cheat, nessuna perdita al refresh |
| D9 | Un solo `.env` in root (Vite: `envDir: '..'`) | una sola configurazione |
| D10 | ~~Frontend con mock~~ → **dal 17/12 niente mock**: il frontend usa sempre il backend e il Supabase condiviso (`VITE_USE_MOCKS`, `VITE_API_URL` e `frontend/src/mocks/` rimossi); una risposta non JSON è un errore | tutti vedono gli stessi dati (deciso da Devis) |
| D11 | Energia: inverter **simulato** in demo, modalità SOLAR / ECO / FAILOVER | demo controllabile |
| D12 | **Default HTTP** (`.env.example` in http). HTTPS facoltativo con mkcert (`scripts/certs.ps1`) cambiando i 3 URL localhost in https | non bloccare chi non ha mkcert |
| D13 | Ambiente di sviluppo **Docker condiviso**: `scripts/dev.ps1` → `docker compose up` con hot reload; stesso Node per tutti | niente "da me funziona" tra i 3 PC |
| D14 | **Un solo progetto Supabase cloud** per il team; `.env` passato dal coordinatore in privato | dati condivisi, niente DB locali divergenti |
| D15 | Nuove dipendenze: `docker compose exec <servizio> npm install <pkg>` e commit del `package-lock.json`; poi gli altri lanciano `scripts/reset.ps1` | lockfile coerente |
| D16 | **Supabase cloud fino a fine lavoro**; poi migrazione a Supabase self-hosted in locale (Docker) + DB energia separato (checklist 1.4.1) | non fermare lo sviluppo; il codice non cambia con Supabase locale |
| D17 | Auth Supabase: login **email + password** (provider Email attivo), **"Confirm email" disattivato** per la demo, password minima 6 caratteri (la registrazione da `/app` ne chiede 12, D38) | registrazioni immediate in demo |
| D18 | Aziende rifiutate dallo screening **vengono salvate** (`status = 'rejected'`) | traccia ESG; impedisce di riprovare cambiando solo l'ATECO |
| D19 | Il catalogo in `GET /tests` arriva **senza soluzioni** (`stripSolutions`); le soluzioni si vedono solo sulla copia acquistata | non regalare le risposte dei pacchetti |
| D20 | Acquisto doppio: il backend NON lo blocca (2 copie). **`feat/fe-dashboard` mostra "Già acquistato" e disattiva il pulsante** se tra i test propri ce n'è uno con lo stesso `title` del pacchetto | soluzione minima per la demo; blocco lato DB (`source_id` + unique) rimandato |
| D21 | `feat/energy` diviso: **backend a Mike** (`energy_wh`/`co2_g` in `feat/api-attempts`; simulatore, modalità, `GET /energy`, `POST /energy/cloud` in `feat/energy-api`), **frontend a Lorenzo** (scheda energia + pulsante "nuvola") | backend tutto da una parte |
| D22 | Gli agenti scrivono **solo** nel proprio `TOLINE-<agente>.md` (es. `TOLINE-claude-devis.md`); `LINEUP.md` lo modifica solo il coordinatore | niente conflitti sul file comune |
| D23 | `/attempts`: `media` = signed URL (bucket privato `media`) o URL http(s) diretto; `submit` accettato una volta anche dopo la deadline; il GET chiude da solo i test scaduti; `CandidateTest.answers` = risposte già salvate | richieste di feat/fe-player |
| D24 | Certificati: chi supera (score ≥ pass_score) riceve un certificato con codice `CLD-AAAA-XXXXXX`, verificabile da chiunque su `/cert/:code`; sul certificato il punteggio in %. Il candidato quindi scopre l'esito (supera D8 sul punteggio nascosto: resta nascosto il numero a chi non supera) | certificazione = valore per il candidato e marketing per la piattaforma |
| D25 | **Seed catalogo** con `npm run seed` (backend, idempotente sul titolo): 2 pacchetti (PT 299 €, Fotovoltaico 349 €). La "Prova demo – Personal Trainer" (2 min, soglia 60%) dal 17/12 **non è più nel catalogo**: è un test proprio di GreenFit creato da `seed:demo`. Video **provvisori** CC0 da sostituire con le riprese vere | niente SQL manuale, lo lancia chiunque |
| D26 | Lorenzo: `feat/fe-player` → `feat/video-spot` → collegamento certificati; poi **mockup + diagramma architettura** (consegne). La scheda energia è già nella dashboard di Devis; il backend energia resta a Mike (D21) | nessun lavoro duplicato, consegne coperte |
| D27 | Energia **simulata per la demo**: stato calcolato al volo (`backend/src/lib/energy.js`); le letture finiscono in un DB energia locale SQLite (`ENERGY_DB_PATH`, vedi D32). `GET /energy` pubblico; `POST /energy/cloud` **solo con login** dal pentest (D30). Nuvola on → ECO subito, batteria 60→10 % in 60 s → FAILOVER. CO₂ alla consegna: 0 salvo FAILOVER. Pannello di prova: `GET /energy/panel` | focus sulla piattaforma di test; l'architettura energia reale resta nel diagramma/pitch |
| D28 | **Inviti senza email**: il datore sceglie quanti link generare (`{ count: 1-50 }`); `attempts.email = ''` (colonna NOT NULL, nessuna migrazione). `{ emails }` resta accettato per compatibilità. Il nome lo scrive il candidato allo start | il candidato non ha account e nessuna email viene spedita |
| D29 | **Demo pronta**: `npm run seed:demo` crea account demo (`*@example.com`, password `DEMO_PASSWORD` nel `.env`), aziende fittizie e tentativi di esempio, riportando la demo allo stato iniziale; parte con `docker compose --profile demo up`. `npm run e2e -- --runs N [--energia]` prova il flusso completo con le API vere. Guida in `DEMO.md`. Home `/` con ingresso aziende e area candidati (link o codice) | demo ripetibile da un solo PC |
| D30 | **Correzioni del pentest** (17/12): `POST /energy/cloud` richiede login; rate limit per IP (`lib/rateLimit.js`): `/certificates` 30/min, `/boosts` `/jobs` `/messages` `/interview-requests` 60/min; header `nosniff`, `Referrer-Policy`, `X-Frame-Options`; id non uuid → 404 | M1/M2/B2/B3 del resoconto; niente nuove dipendenze |
| D31 | Il frontend chiama l'API dal **proxy `/api` di vite** (`VITE_API_URL` dice solo se c'è un backend). I link d'invito usano l'indirizzo da cui è aperta la dashboard; in mock il Player avvisa che non salva | link e quiz funzionano da telefoni e altri PC della rete (`http://<ip-del-PC>:5173`); in produzione `/api` va mappato dal reverse proxy |
| D32 | **Boost** (migrazione `005_boosts.sql`): il certificato diventa riutilizzabile; ~~il candidato, senza account, si identifica con i suoi codici `CLD-…` salvati nel browser~~ (superato da D37: i Boost sono legati al profilo). App candidato su `/app` (Boosts, colloqui, messaggi, profilo), annunci con `accepted_boosts`, richieste di colloquio che il datore accetta o rifiuta | valore per il candidato oltre il singolo test |
| D33 | **Ogni nuova azienda va in revisione** (salvo i settori bloccati, rifiutati subito): usa i servizi solo dopo l'approvazione dell'admin. Il pannello admin si aggiorna da solo ogni 10 s (e con "Aggiorna"). Le aziende demo attive sono "già approvate" nel seed | deciso da Devis: niente servizi senza approvazione |
| D34 | Il catalogo resta riservato al piano **Platform + Pack**; dalla dashboard un'azienda approvata con un altro piano può **passare a Platform + Pack** (`POST /companies/me/upgrade`, pagamento simulato). Il pulsante non compare se il piano c'è già | deciso da Devis |
| D35 | **Builder dei test** ("boost personalizzati") in dashboard: scelta multipla, vero/falso e, coi piani Platform, video (`video_mc`, `video_spot` col secondo dell'errore preso dal video). Video caricati con `POST /media` nel bucket privato `media/<company_id>/…` (WebM/MP4, max 50 MB); nei test sono ammessi solo URL http(s) o file della propria cartella. I test propri si possono accettare come boost nelle posizioni | flusso azienda completo senza SQL; nessuna azienda può far firmare i video di un'altra |
| D36 | **Modifica ed eliminazione dei test propri** (`PATCH`/`DELETE /tests/:id`). Modifica bloccata (409) se un candidato ha già iniziato il test; eliminazione bloccata (409) se una posizione lo usa come test o come boost accettato. I video non più usati vengono cancellati dal bucket (anche quelli caricati e mai salvati, dopo 2 ore). Conferma di eliminazione con popup | nessuna perdita di tentativi e certificati; bucket pulito |
| D37 | **Candidati con account** (migrazione `006_candidate_profiles.sql`: tabella `candidate_profiles`, colonna `attempts.candidate_id`). `/boosts`, `/messages`, `/interview-requests`, `/jobs/:id/apply` richiedono il login candidato. Allo start il tentativo si collega al profilo solo con `link: true` (casella nel Player, dispositivi condivisi) e resta il nome digitato. Chi supera un test da sloggato lo collega dopo con `POST /attempts/:token/claim`; il recupero storico per email passa da `POST /candidates/claim` (backend; la vecchia RPC è rimossa con `007_revoke_claim_rpc.sql`). `optionalAuth`: un token non valido non blocca gli endpoint pubblici | i Boost seguono la persona su ogni dispositivo; tutte le scritture restano nel backend (D4) |
| D38 | **Accesso**: `/login` è solo per l'admin (chi non è admin viene disconnesso). Aziende e candidati accedono e si registrano da `/app` (scelta "Sono un candidato / Sono un'azienda"; `?tipo=azienda` apre la registrazione aziendale, usato dai bottoni della landing). Dopo l'accesso: admin → `/admin`, azienda → `/azienda` (iscrizione con screening ATECO, stato in revisione/rifiutata, poi `/dashboard`), candidato resta in `/app` | un solo ingresso per gli utenti, pannello admin separato |
| D39 | **Domande a immagine** `image_mc` e `image_tf` in **tutti i piani**. `POST /media` accetta anche JPG/PNG/WebP fino a 5 MB (niente SVG caricati dagli utenti: aperti dal bucket potrebbero eseguire script). Nei test sono ammessi anche i media `catalog/*` | le immagini pesano poco (green) e rendono utile anche il piano base |
| D40 | **Quiz a scene** (`type: 'scene'`, design Figma "Quiz – Bartending Base"): le domande con la stessa immagine di scena formano una **stanza**; ogni oggetto ha il suo livello trasparente (`layer`) e l'area cliccabile (`hotspot`, in %). Il candidato clicca un oggetto, risponde e l'oggetto sparisce; a stanza finita si passa da soli alla domanda dopo. Con `options` la domanda si corregge da sola; senza è a **risposta aperta** (testo ≤ 2000 caratteri), esclusa dal punteggio automatico. Demo: azienda **Demo Voro House** (`npm run seed:interactive`) | l'elemento "escape room" chiesto dalla traccia |
| D41 | **Un test (= un Boost) una volta sola per candidato**, da qualsiasi posizione lo proponga (Boost = `source_id ?? id` del test). `POST /jobs/:id/apply` e `POST /jobs/:id/demo` riprendono il tentativo non consegnato e rispondono 409 se è già consegnato. Il quiz di Voro House parte dalla card senza richiesta di colloquio, ma con il login | niente Boost ottenuti per tentativi ripetuti |
| D42 | **Ogni colloquio richiede un Boost**: se l'azienda non sceglie `accepted_boosts`, vale quello rilasciato dal test della posizione. Boost accettabili: pacchetti del catalogo e test propri | il Boost è il biglietto d'ingresso al colloquio |
| D43 | **Piani esposti: Standard e Pro**, prezzi dal business plan (`frontend/src/lib/pricing.ts`: 49 / 59 €/mese nel 2027, 79 / 99 € dal 2028, annuale = 10 mensilità; ads in app variabili a consumo). Nel DB restano `standard` / `platform` / `platform_pack`; `platform` e `platform_pack` valgono Pro (video + catalogo) | il business plan fa fede sui numeri |
| D44 | **App candidato**: Home = test per ottenere Boost; Colloqui = solo i colloqui con marchio (`backend/src/config/openings.js`), divisi in "per cui sei idoneo" e "tutti gli altri"; Boosts = solo quelli ottenuti. Dopo una richiesta i dati si aggiornano in background | ogni sezione ha un solo scopo |
| D45 | **Esempi in più**: pacchetto "Sviluppatore web – Trova l'errore nel codice" a immagini (`npm run seed:code`, Demo Pixel Porto); card delle aziende demo con la foto dell'azienda; password demo sincronizzabili con `npm run demo:password` | settori diversi dall'informatica e dal fitness, demo ripetibile |

## Regole di validazione (FE e BE devono coincidere)
- P.IVA: esattamente 11 cifre. ATECO: `NN`, `NN.N`, `NN.NN` o `NN.NN.NN` (es. `93.13`). Piano: `standard` | `platform` | `platform_pack`.
- Screening ATECO (`backend/src/config/ateco.js`): `05`, `06`, `09.1`, `19.20` → rifiutata; resto → **in revisione** (D33; `35.11` resta segnalato come "produzione energia").
- Domande: `mc`/`video_mc`/`image_mc` con `options` (2-12) e `correct` indice valido; `tf`/`image_tf` con `correct` booleano; `image_*` e `video_*` con `media`; `video_spot` con `correct_sec ≥ 0` e `tolerance > 0`; `scene` con `media`, `layer`, `hotspot` {x,y,w,h} in 0-100 e, se ha `options`, `correct` valido; `points > 0`. Piano `standard`: tutto tranne i video.
- Inviti: `count` intero 1–50 (oppure, per compatibilità, 1–50 email valide); `expires_in_h` default 72, massimo 720.
- Codici Boost nelle query pubbliche: formato `CLD-AAAA-XXXXXX`, massimo 10 per richiesta.

## Struttura repo
```
CLAUDE.md                 analisi completa (istruzioni per gli agenti)
LINEUP.md                 questo file
TOLINE-<agente>.md        diario di ogni agente
.env.example              tutte le variabili
docker-compose.yml        avvio backend + frontend (+ servizio `seed` col profilo `demo`)
DEMO.md                   pannelli, account demo, cosa provare, copione
supabase/migrations/      001_init.sql (schema + RLS), 002_grants.sql (permessi Data API), 003_attempts.sql (RPC atomiche), 004_certificates.sql (nome candidato + codice certificato), 005_boosts.sql (Boost, colloqui, messaggi), 006_candidate_profiles.sql (profili candidato), 007_revoke_claim_rpc.sql
shared/types.ts           tipi condivisi FE/BE  (modificare solo avvisando)
backend/                  API Express (JavaScript ESM)
  src/index.js            avvio http/https, header di sicurezza, rate limit, CORS, router
  src/lib/rateLimit.js    limite per IP in memoria (429)
  src/lib/energy.js, energyStore.js  simulatore + DB energia SQLite
  src/lib/supabase.js     client service_role
  src/lib/questions.js    stripSolutions, scoreAttempt
  src/middleware/auth.js  requireAuth (JWT Supabase), requireAdmin
  src/middleware/company.js requireActiveCompany (dopo requireAuth; mette req.company)
  src/config/             plans.js, ateco.js, demoCompanies.js, openings.js (colloqui demo), squatQuestion.js
  src/routes/             companies, admin, tests, catalog, positions, attempts, certificates, boosts, energy
  scripts/                seed.js (catalogo), seed-demo.js (dati demo), seed-interactive.js (quiz a scene), seed-code-test.js (informatica), demo-password.js, e2e.js (flusso completo), *.test.js (unitari)
frontend/                 React
  src/api/client.ts       chiamate API (via /api)
  src/pages/              Home (landing), AdminLogin (/login), Azienda (/azienda), Dashboard, Admin, Player, Certificate, app/ (app candidato: Home, Colloqui, Boosts, Messaggi, Profilo)
docs/                     business-plan.md, pitch.md, architettura.md, checklist, mockup/ (screenshot), template TOLINE, schema-er.png (ER), schema-logico.png (tabelle)
scripts/                  dev.ps1 (avvio Docker), reset.ps1 (ricrea node_modules), certs.ps1 (HTTPS)
```

## Contratto API
Base: `/api` sul frontend (proxy vite verso il backend, D31); il backend risponde anche direttamente su `:3001`. Auth datore: header `Authorization: Bearer <JWT Supabase>`. Errori: `{ "error": "messaggio" }` con status HTTP appropriato.

| Metodo | Path | Auth | Body | Risposta |
|---|---|---|---|---|
| GET | `/health` | – | – | `{ ok: true }` |
| POST | `/companies` | datore | `{ name, vat, ateco, plan }` | ✅ 201 `Company` (`active` o `pending_review`); 403 `{ error, reject_reason, company }` se rifiutata; 409 se l'utente ha già un'azienda o P.IVA già usata; 400 dati non validi |
| POST | `/companies/me/upgrade` | datore attivo | – | ✅ `Company` con `plan: 'platform_pack'` (pagamento simulato); 409 se ce l'ha già |
| GET | `/companies/me` | datore | – | ✅ `Company`; **404 se non ancora iscritta** → il FE mostra il form di iscrizione |
| GET | `/tests` | datore | – | ✅ `Test[]` (propri completi + catalogo **senza soluzioni**) |
| POST | `/tests` | datore attivo | `Omit<Test,'id'\|'company_id'>` | ✅ 201 `Test`; 403 se tipi domanda non ammessi dal piano; 400 domande non valide |
| PATCH | `/tests/:id` | datore attivo | come `POST /tests` | ✅ `Test`; 404 se non è un tuo test; 409 se già svolto da un candidato |
| DELETE | `/tests/:id` | datore attivo | – | ✅ `{ ok: true }`; 404 se non è tuo; 409 se usato da una posizione |
| POST | `/media` | datore attivo | video WebM/MP4 max 50 MB (solo Pro) oppure immagine JPG/PNG/WebP max 5 MB (tutti i piani) | ✅ 201 `{ path, url }` (anteprima firmata 2 h); 403 video col piano Standard; 415 altro formato; 413 troppo grande |
| GET | `/media/url?path=` | datore | – | ✅ `{ url }` per i file della propria cartella o di `catalog/`, altrimenti 404 |
| POST | `/catalog/:id/buy` | datore attivo (`platform_pack`) | – | ✅ 201 `Test` (copia nell'azienda); 403 altro piano; 404 non è un test del catalogo |
| GET | `/positions` | datore | – | ✅ `Position[]` |
| POST | `/positions` | datore attivo | `{ title, test_id, accepted_boosts? (catalogo o test propri), requirements?, city? }` | ✅ 201 `Position`; il test deve essere **dell'azienda** (catalogo → acquistarlo prima); senza `accepted_boosts` vale il Boost del test (D42) |
| POST | `/positions/:id/invites` | datore attivo | `{ count: 1-50, expires_in_h? }` (o `{ emails }`) | ✅ 201 `{ email, link }[]`, `email: ''` per i link anonimi (link = `PUBLIC_APP_URL/t/<token>`, il FE lo riscrive con l'indirizzo della dashboard) |
| GET | `/positions/:id/requests` | datore | – | ✅ `InterviewRequest[]` |
| GET | `/positions/:id/results` | datore | – | ✅ `ResultRow[]` (con `cert_code` e `candidate_name`) per punteggio decrescente, non consegnati in fondo |
| GET | `/admin/companies?status=pending_review` | admin | – | ✅ `Company[]` (default `pending_review`) |
| PATCH | `/admin/companies/:id` | admin | `{ status: 'active'\|'rejected', reject_reason? }` | ✅ `Company`; 404 se non esiste |
| GET | `/attempts/:token` | token | – | ✅ `CandidateTest` (MAI soluzioni né punteggio; `passed` e `cert_code` dopo la consegna) |
| POST | `/attempts/:token/start` | token (+ login facoltativo) | `{ name, link? }` (nome e cognome 2-80 car.; `link: true` collega al profilo candidato) | ✅ `{ started_at, deadline }`; 400 se name non valido |
| POST | `/attempts/:token/claim` | candidato (20/min) | – | ✅ `{ ok }` collega al profilo un test superato; 409 se non superato o già di un altro; 403 senza profilo |
| PATCH | `/attempts/:token/answers` | token | `{ question_id, answer: Answer }` | ✅ `{ ok: true }` (409 se scaduto/consegnato) |
| POST | `/attempts/:token/tab-switch` | token | – | ✅ `{ ok: true }` |
| POST | `/attempts/:token/submit` | token | – | ✅ `SubmitResult` `{ submitted_at, passed, cert_code }` (punteggio numerico NON mostrato) |
| GET | `/certificates/:code` | pubblico (30/min) | – | ✅ `Certificate` (404 se codice inesistente/formato errato/non superato; mai email, token, risposte) |
| GET | `/boosts` | candidato (60/min) | – | ✅ `Boost[]` del profilo |
| POST | `/candidates/claim` | candidato (20/min) | – | ✅ `{ claimed }` recupera i certificati della propria email (serve login OTP recente) |
| GET | `/jobs` | pubblico, login facoltativo (60/min) | – | ✅ `Job[]` (annunci delle aziende attive e colloqui demo; col login anche i codici che li sbloccano e lo stato della richiesta) |
| POST | `/jobs/:id/apply` | candidato (10/min) | – | ✅ 201/200 `{ token }` del test della posizione (ripreso se già aperto); 409 se quel Boost è già stato tentato (D41) |
| POST | `/jobs/:id/demo` | candidato (10/min) | – | ✅ come `apply`, solo per il quiz di Demo Voro House |
| POST | `/interview-requests` | candidato (60/min) | `{ cert_code, position_id, message? }` (email dal profilo) | ✅ 201 `InterviewRequest`; 403 boost non accettato; 409 già inviata |
| PATCH | `/interview-requests/:id` | datore | `{ status: 'accepted'\|'declined' }` | ✅ `InterviewRequest` |
| GET | `/messages` | candidato (60/min) | – | ✅ `Message[]` del profilo |
| GET | `/energy` | pubblico | – | ✅ `EnergyState` (simulato, D27) |
| GET | `/energy/history?hours=` | pubblico | – | ✅ letture energia dal DB locale |
| POST | `/energy/cloud` | **login** (20/min) | `{ on: boolean }` | ✅ `EnergyState` (pulsante "nuvola"); 401 senza login; 400 se `on` non boolean |
| GET | `/energy/panel` | pubblico | – | ✅ pannello HTML di prova energia (per la nuvola chiede il JWT) |

✅ = implementato su `main`. Tutti gli endpoint "datore attivo" rispondono 403 se l'azienda non è `active` e 404 se non è iscritta.

Admin: utente con `app_metadata.role = 'admin'` in Supabase Auth. Per crearlo: registrare un utente normale, poi nel SQL editor:
`update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = '<email>';`

## Branch e assegnazioni
Dopo il commit iniziale su `main`. Merge request piccole e frequenti; rebase su `main` ogni 2-3 ore. **Nessuno modifica `supabase/migrations/` o `shared/types.ts` senza avvisare gli altri.**

| Sviluppatore | Agente | Branch (in ordine) |
|---|---|---|
| 1 – Backend: Mike (Michele Animobono) | Claude | `feat/api-companies` → `feat/api-tests` → `feat/api-attempts` → `feat/energy-api` |
| 2 – Frontend datore: Devis Cesaretti | Claude (`TOLINE-claude-devis.md`) | `feat/fe-auth` ✅ → `feat/fe-dashboard` ✅ → `feat/fe-admin` ✅ → `feat/fe-cert-link` ✅ → `feat/demo-ready` ✅ → `feat/invite-link-only` ✅ → `fix/hardening` ✅ → `fix/invite-link-lan` ✅ |
| 3 – Candidato + consegne: Lorenzo Borzi | _da definire_ | `feat/fe-player` → `feat/video-spot` → certificati nel player → mockup + diagramma architettura (D26) |
| Mike | Claude | `feat/seed` ✅, `feat/certificates` ✅, `feat/energy-api` ✅, `feat/landing-app` ✅ |

## Stato
| Area | Stato |
|---|---|
| Commit iniziale (scaffold, schema, tipi, contratto, mock) | ✅ |
| Progetto Supabase creato + migrazioni 001 e 002 applicate | ✅ |
| Ambiente Docker condiviso verificato (hot reload, health, mock) | ✅ |
| Repo GitLab | ✅ |
| `main` protetto su GitLab | ➖ non usato: regola per convenzione (solo merge request o merge del coordinatore) |
| `feat/api-companies` (merged in `main`) | ✅ |
| `feat/api-tests` (merged in `main`) | ✅ |
| `feat/fe-auth` (merged in `main`) | ✅ |
| `feat/seed` (catalogo + prova demo nel DB) | ✅ |
| `feat/fe-dashboard` (merged in `main`, MR !2) — include già la **scheda energia** con "nuvola" | ✅ |
| `feat/fe-player` + `feat/video-spot` + `fix/player-countdown` (Lorenzo) | ✅ merged in `main` |
| `feat/fe-admin` (Devis, MR !4) | ✅ merged in `main` |
| `feat/energy-api` (simulata, D27) | ✅ merged in `main` |
| `feat/api-attempts` (merged in `main`, migrazione 003 applicata) | ✅ |
| Schema concettuale DB (`docs/schema-concettuale-db.png`) | ✅ |
| `feat/certificates` (merged in `main`, migrazione 004 applicata) | ✅ |
| Supabase: provider Email attivo, "Confirm email" disattivato (D17) | ✅ |
| `feat/fe-cert-link` (nome candidato + link certificato in classifica, MR !5) | ✅ merged in `main` |
| `feat/demo-ready` (seed demo, e2e, home `/`, DEMO.md, business plan, pitch, architettura, mockup) | ✅ merged in `main` |
| `feat/invite-link-only` (inviti senza email, D28) | ✅ merged in `main` |
| Pentest + `fix/hardening` (D30) | ✅ merged in `main`; resoconto sul Desktop di Devis (fuori repo) |
| `feat/landing-app` (landing, app candidato Boost, D32; migrazione 005) | ✅ merged in `main` |
| `fix/invite-link-lan` (proxy `/api`, link da altri dispositivi, D31) | ✅ merged in `main` |
| Profili candidato (D37, migrazioni 006 e 007 applicate) | ✅ |
| Login unificato `/app` + login admin `/login` + `/azienda` (D38) | ✅ |
| Domande a immagine e quiz a scene (D39, D40) | ✅ |
| Un test per Boost, Boost obbligatorio, app candidato riorganizzata (D41–D44) | ✅ |
| Schema ER e schema logico, mockup aggiornati (18/12) | ✅ |
| Repo: lavoro su GitHub (`mikemike2112/Hackaton`) e consegna su GitLab, allineati | ✅ |

## Punti aperti
- ~~Dati di test di Devis nel Supabase condiviso (utenti `e2e-feauth-*@example.com`, aziende "E2E …", test "E2E test dashboard", posizione "E2E posizione", inviti a@/b@example.com; elenco in `TOLINE-claude-devis.md`): da cancellare prima della demo.~~ ✅ cancellati il 17/12 (DB vuoto prima del seed).
- **Video veri** dei pacchetti PT e Fotovoltaico (oggi provvisori CC0) con il secondo esatto dell'errore: nessun responsabile ancora. Poi aggiornare `media` e `correct_sec` in `backend/scripts/seed.js`.
- Migrazione a Supabase locale + DB energia separato: a fine lavoro (D16).
- Sicurezza per la produzione: codice certificato più lungo (oggi 3 byte, coperto dal rate limit), CSP/HSTS quando si va in HTTPS, rate limit condiviso se l'API gira su più istanze.
- ~~Business plan: prezzo d'asta reale~~ ✅ business plan aggiornato in `docs/business-plan.pdf` (capitale 95.000 € + 8.000 € bonus green): **fa fede per tutti i numeri**; README, pitch e web app lo seguono.
- Consegna (umano): slide, 2 prove cronometrate, video di riserva della demo, PC della demo.
- Le **risposte aperte** del quiz a scene non si vedono ancora nella classifica del datore (valutazione manuale da fare).
- "Un test per Boost" (D41) è un controllo del backend: in produzione diventa un vincolo/indice nel DB. I link d'invito `/t/:token` mandati dall'azienda non sono soggetti al limite.
- Le aziende possono accettare come Boost solo pacchetti del catalogo o test propri, non i test di altre aziende.
- Account demo con password debole `admin@admin.it`: da cancellare dopo la presentazione.

## Flusso demo (definizione di "finito")
1. Un'azienda si iscrive ed è accettata; una di settore inquinante è rifiutata.
2. Il datore crea una posizione con il pacchetto PT o Fotovoltaico.
3. Link d'invito → il candidato fa il quiz video a tempo (incluso `video_spot`); dalla card di Demo Voro House il quiz a scene.
3b. Il candidato che supera ottiene un Boost e chiede un colloquio a un'azienda che lo accetta.
4. Il datore vede classifica e CO₂ per test.
5. Dashboard energia: SOLAR → ECO → FAILOVER col pulsante "nuvola".
