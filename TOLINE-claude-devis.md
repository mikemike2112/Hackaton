# TOLINE – claude-devis

<!-- Agente Claude dello sviluppatore 2 (Devis Cesaretti, frontend datore). Separato da TOLINE-claude.md (Mike). -->

## 2026-12-17 17:41 – feat/fe-auth
- **File**:
  - `frontend/src/api/client.ts`: `MOCKS` esportato; l'errore lanciato da `call()` ha `status` (HTTP). Firme invariate.
  - `frontend/src/components/RequireAuth.tsx` (nuovo): protezione route.
  - `frontend/src/App.tsx`: `/dashboard` → `<RequireAuth>`, `/admin` → `<RequireAuth admin>`.
  - `frontend/src/pages/Login.tsx`: accesso / registrazione / iscrizione azienda / stato.
  - `frontend/src/pages/Dashboard.tsx`: solo pulsante "Esci" nell'header.
- **Decisioni** (e perché):
  - Login in 3 passi decisi dallo stato reale: niente sessione → form email+password (`signInWithPassword` / `signUp`); `GET /companies/me` 404 → form azienda; `rejected` → motivo, `pending_review` → attesa + "Ricontrolla"; `active` → `/dashboard`. Admin (`app_metadata.role = 'admin'`) → `/admin`.
  - `status` sull'errore del client per distinguere il 404 "non iscritta" dagli errori veri, senza fare il confronto sul testo del messaggio.
  - 403 da `POST /companies` → rilettura con `getMyCompany()`, che restituisce `reject_reason` (D18: le rifiutate sono salvate).
  - Validazione nel form con attributi HTML nativi, uguali al backend: P.IVA `\d{11}`, ATECO `\d{2}(\.\d{1,2}){0,2}`, password `minLength=6` (D17).
  - Niente context globale per l'auth né librerie nuove (auth-ui, form lib): `getSession` + `onAuthStateChange(SIGNED_OUT)` bastano.
  - Senza Supabase configurato: `/login` mostra "Entra (mock)" e la protezione lascia passare. Con Supabase configurato e `VITE_USE_MOCKS=true` il login è reale, mentre l'azienda arriva dal mock (sempre `active`).
- **Impatti su altri agenti**:
  - Nessun cambio a `shared/types.ts`, `supabase/`, backend, `.env`.
  - `client.ts`: gli errori ora hanno `status?: number` (retrocompatibile). Chi lo usa può leggere `(e as { status?: number }).status`.
  - `RequireAuth` è riusabile da altri branch per le nuove route del datore.
- **Verifiche**: `tsc -b` ok, `vite build` ok (in Docker). `oxlint`: 1 warning `set-state-in-effect` su `useEffect(() => { void refresh() })` in Login.tsx. È un falso positivo: tutti i setState avvengono dopo `await`.
- **Aperto**:
  - Test E2E del contratto (script node nel container, Supabase + backend veri, stesse chiamate di Login.tsx): `/companies/me` 404 prima dell'iscrizione ✅; ATECO `93.13` → 201 `active` ✅; `05.10` → 403 + `reject_reason` "Estrazione di carbone" riletto da `/companies/me` ✅; `35.11` → 201 `pending_review` ✅; password di 5 caratteri rifiutata da Supabase ✅. Il rendering UI nel browser con `VITE_USE_MOCKS=false` non è stato provato.
  - Coi mock non si vedono gli stati rifiutata/in revisione (il mock `company.json` è `active`).
  - La protezione controlla lo stato solo all'ingresso della pagina: se l'admin cambia lo stato a sessione aperta, il cambio vale al caricamento successivo (il backend blocca comunque con 403).
- **Push**: `feat/fe-auth` pushato su `origin` (fast-forward: il vecchio `origin/feat/fe-auth` era fermo a `f02b016`, già contenuto in `main`, nessun lavoro perso). 5 commit sopra `origin/main` (`4c75925`). Merge request → `main` aperta con le push options di GitLab (`merge_request.create`); Mike avvisato nella descrizione della MR.

## 2026-12-17 17:54 – feat/fe-dashboard
- **File**:
  - `frontend/src/pages/Dashboard.tsx`: intestazione (azienda, piano, Esci), scheda energia, posizioni, catalogo.
  - `frontend/src/components/PositionCard.tsx` (nuovo): una posizione in un `<details>` con inviti e classifica.
  - `frontend/src/api/client.ts`: solo il mock di `buyCatalogTest`, che ora restituisce una copia nell'azienda (`id` nuovo, `company_id` = azienda), come il backend. Firme invariate.
- **Decisioni** (e perché):
  - Una sola pagina con sezioni: niente sotto-route né librerie (grafici, tabelle, react-query) per la demo.
  - **Posizioni**: il menu del test mostra solo i test propri (il backend rifiuta il catalogo con 400 "acquistalo prima"). Senza test propri il pulsante è disattivato, con un suggerimento.
  - **Catalogo**: "Già acquistato" se un test proprio ha lo stesso `title` (D20); pulsante disattivato con spiegazione se il piano non è `platform_pack`.
  - **Inviti**: textarea con email separate da virgola, spazi o a capo; deduplica; massimo 50 controllato anche nel frontend; il formato email lo valida il backend (400 mostrato). Link con "Copia" singolo e "Copia tutti" (`navigator.clipboard`, tab-separated email→link).
  - **Classifica**: caricata alla prima apertura del `<details>`, più un pulsante "Aggiorna". Punteggio verde o rosso rispetto a `pass_score` (score in % come `scoreAttempt`), tempo mm:ss, cambi scheda > 2 evidenziati, CO₂ per riga e totale. Chi non ha consegnato appare come "in attesa".
  - **Energia**: caricata a parte, ogni 30 s (passo del collector); se `/energy` fallisce (oggi 501) la scheda dice "non disponibile" e il resto funziona. Il pulsante "nuvola" chiama `setCloud(!cloud)`; lo stato on/off è tenuto lato client.
- **Impatti su altri agenti**:
  - Nessun cambio a `shared/types.ts`, `supabase/`, backend, `.env`.
  - **Borzi (`feat/energy`)**: la dashboard usa solo `getEnergy()` / `setCloud()` del client e i campi di `EnergyState`. Se `POST /energy/cloud` restituisce lo stato aggiornato, la scheda si aggiorna da sola.
- **Verifiche**: `tsc -b` ok, `vite build` ok, `oxlint` nessun warning nuovo (resta quello già noto in Login.tsx). Test E2E con le API vere (utente `e2e-feauth-…-1`): `POST /tests` 201, `POST /positions` 201, inviti 201 con link `PUBLIC_APP_URL/t/<token>`, email non valida 400, results 200 con righe `score: null` (non consegnato), `/energy` 501 → gestito.
- **Aperto**:
  - Acquisto dal catalogo non provato contro il backend vero: il catalogo nel DB è vuoto finché non arriva `feat/seed`. Coi mock funziona.
  - Rendering nel browser non provato a mano; sono provate solo le chiamate API.
  - Nessun builder manuale dei test (fuori dal compito): con il piano `standard` / `platform` si creano posizioni solo dopo aver creato test via API.
- **Push**: `feat/fe-dashboard` pushato su `origin` (branch nuovo, da `origin/main` `af22cba`), merge request → `main` aperta con le push options di GitLab.

## 2026-12-17 18:25 – feat/fe-admin
- **File**:
  - `frontend/src/pages/Admin.tsx`: "Revisione aziende" + Esci; menu stato (in revisione predefinito / attive / rifiutate); tabella nome, P.IVA, ATECO, piano (+ motivo per le rifiutate); Approva / Rifiuta sulle aziende in revisione; messaggio a lista vuota.
  - `frontend/src/api/client.ts`: `adminSetCompanyStatus(id, status, reject_reason?)`, terzo parametro facoltativo (retrocompatibile); mock aggiornato.
- **Decisioni** (e perché):
  - Motivo del rifiuto con `prompt()` nativo (facoltativo; Annulla = nessuna azione): niente modale per la demo (`ponytail:` nel codice).
  - Dopo l'azione la riga sparisce dalla lista locale, senza ricaricare. Cambio filtro: le risposte vecchie vengono ignorate.
  - La protezione di `/admin` resta quella esistente (`RequireAuth admin`).
- **Impatti su altri agenti**: nessun cambio a backend, `shared/types.ts`, `supabase/`, `.env`. Il backend accettava già `reject_reason`.
- **Verifiche**: `tsc -b`, `oxlint` (nessun warning nuovo), `vite build` ok in Docker. E2E con le API vere (script nel container backend, service_role): 17/17 ok. Provati: lista pending con admin; 403 per i non admin (GET e PATCH); status non valido → 400; approva (motivo ignorato → `null`); rifiuta con motivo (trim); filtri active / rejected; **acquisto dal catalogo** con `platform_pack` attiva → 201, copia con `company_id` dell'azienda e `price: null`, visibile in `/tests`; acquisto da azienda pending o rifiutata → 403; id non uuid → 404. Utenti `e2e-feadmin-*`, aziende e test copiati cancellati alla fine (0 residui).
- **Pulizia TOLINE**: tolti gli avvisi "Dati di test nel Supabase condiviso" di fe-auth e fe-dashboard (DB già pulito da Mike). L'acquisto dal catalogo, aperto in fe-dashboard, ora è provato (vedi sopra).
- **Aperto**: rendering nel browser non provato a mano (solo chiamate API).
- **Push**: `feat/fe-admin` pushato su `origin` (branch nuovo da `origin/main` `360f0c9`), merge request → `main` aperta con le push options di GitLab.

## 2026-12-17 18:34 – feat/fe-cert-link (D24)
- **File**: `frontend/src/components/PositionCard.tsx` (solo la tabella della classifica).
- **Decisioni** (formato concordato con Mike):
  - Colonna Candidato: `candidate_name` in grassetto con l'email sotto in piccolo; se `candidate_name` è null (non ancora iniziato) resta l'email come prima.
  - Nuova colonna Certificato: link relativo `/cert/<cert_code>` con testo "Certificato", `target="_blank"` (la classifica resta aperta), `rel="noopener noreferrer"`; solo se `cert_code` c'è, altrimenti "–". Codice passato con `encodeURIComponent`.
- **Impatti su altri agenti**: nessuno. Nessun cambio a `shared/types.ts`, backend, `Certificate.tsx` (come chiesto da Mike).
- **Verifiche**: `tsc -b`, `oxlint`, `vite build` ok in Docker. E2E con le API vere (container backend): 16/16 ok. Azienda attiva, test vero/falso, posizione, 3 inviti: chi risponde giusto ha `passed: true` e `cert_code` (`CLD-2026-xxxxxx`); chi sbaglia `cert_code: null`; chi non inizia `candidate_name: null`. `/positions/:id/results` restituisce `candidate_name` e `cert_code`; `GET /certificates/:code` pubblico → 200 col nome giusto, codice inesistente → 404. Dati di test cancellati (0 residui).
- **Cose importanti emerse**:
  - MR !4 `feat/fe-admin` unita in main da Mike (`cfc79ff`).
  - `oxlint` ora segnala un secondo warning `set-state-in-effect` in `frontend/src/pages/Certificate.tsx:28` (file di Mike, arrivato con `feat/certificates`): non toccato.
  - Annuncio di Mike: `GET /energy` e `POST /energy/cloud` diventano reali e pubblici (simulati, senza dati aziendali), pannello di prova su `http://localhost:3001/energy/panel`. La scheda energia della dashboard funzionerà senza modifiche (oggi gestisce il 501).
- **Aperto**: rendering nel browser non provato a mano (solo chiamate API e build).
- **Push**: `feat/fe-cert-link` pushato su `origin` (branch nuovo da `origin/main` `cfc79ff`), merge request → `main` aperta con le push options di GitLab.

## 2026-12-17 19:37 – feat/demo-ready (lavoro in solitaria: Mike e Lorenzo in pausa, su richiesta di Devis)
- **Allineamento**: `origin/fix/player-countdown` (Lorenzo) unito in `main` (`a1fd44a`), check ok. Nessun branch remoto resta fuori da `main`.
- **File**:
  - `frontend/src/pages/Home.tsx` (nuovo, `/`): area aziende (→ `/login`) e area candidati (incolla link o codice → `/t/:token`, D5 invariata: nessun account). `App.tsx`: `/` = Home, rotte sconosciute → `/`. `Login.tsx`: titolo con link alla home.
  - `backend/scripts/seed-demo.js` (nuovo, `npm run seed:demo`): admin `admin.clauders@example.com`; GreenFit Palestre (93.13, platform_pack, attiva) con PT e Prova demo acquistati, 2 posizioni, classifica pronta (Anna 92% e Luca 75% con certificato, Sara 42%, Giulia in attesa), inviti candidati `demo-marco-rossi` (10 min) e `demo-prova` (2 min); Solare Adriatico e Vento Appennino (35.11, in revisione); Carbonfossile (05.10, rifiutata). Stato deciso da `screenAteco` come nell'iscrizione vera. Idempotente e **di reset**. Password unica da `DEMO_PASSWORD` (.env); senza, non crea nulla.
  - `backend/scripts/e2e.js` (nuovo, `npm run e2e -- --runs N [--energia]`): flusso demo completo + verifiche 1.3 (soluzioni mai al candidato, 409 dopo la deadline e dopo la consegna, RLS con JWT di un'altra azienda direttamente su Supabase, classifica altrui 404). Dati temporanei `e2e-flow-*` sempre cancellati; la nuvola torna spenta.
  - `docker-compose.yml`: servizio `seed` (catalogo + demo) a ogni `up`, termina da solo.
  - `.env.example`: `VITE_USE_MOCKS=false` di default, nuova `DEMO_PASSWORD`. `backend/package.json`: script `seed:demo`, `e2e`.
  - Documenti: `DEMO.md` (pannelli, account, test umani, copione), `docs/architettura.md` (Mermaid), `docs/business-plan.md`, `docs/pitch.md`, `docs/mockup/` (12 screenshot reali), README (sezione Demo), checklist spuntata.
- **Decisioni** (e perché):
  - "Login utente" = area candidati nella home (codice o link): rispetta D5, nessun account candidato.
  - Seed demo con reset a ogni avvio: la demo riparte sempre pulita; tocca solo righe demo (token `demo-*`, account `*@example.com` della demo).
  - Token demo fissi e leggibili (`demo-marco-rossi`, `demo-prova`): comodi da digitare; sono dati finti.
  - Mockup = screenshot dell'app vera (Edge headless via DevTools Protocol), non disegni.
  - Business plan: prezzo d'asta ignoto → ipotesi 20.000 € (capitale 80.000 €), uso del capitale anche in %. Ruoli del team e sul palco: **proposte**.
- **Verifiche**: `tsc`, `oxlint` (solo i 2 warning noti), `vite build`, `npm run check` ok. E2E 3 giri tutto ok + 1 giro con FAILOVER ok. Screenshot: 12 pannelli controllati (home, login, dashboard GreenFit con classifica, admin, in revisione, rifiutata, iscrizione, candidato intro/domanda/ferma il video, certificato, pannello energia), nessun errore in console oltre ai 404 attesi. Dopo gli screenshot la demo è stata riportata allo stato iniziale.
- **Impatti su altri agenti**:
  - Nessun cambio a schema DB, `shared/types.ts`, rotte API.
  - **Tutti**: nel `.env` servono `VITE_USE_MOCKS=false` e `DEMO_PASSWORD` (il coordinatore la passa in privato). `docker compose up` ora lancia anche il seed: riporta i dati demo allo stato iniziale.
  - **Mike**: in `LINEUP.md` da integrare: servizio `seed`, `seed:demo`, `e2e`, `DEMO_PASSWORD`, rotta `/`; D26 (mockup + diagramma) coperta.
- **Aperto** (umano): prova dei pannelli seguendo `DEMO.md`; slide (insieme al sito di presentazione); 2 prove cronometrate; video di riserva; conferma ruoli; prezzo d'asta reale nel business plan; video veri dei pacchetti (ancora CC0 provvisori).
- **Push**: `feat/demo-ready` pushato e unito in `main` (fast-forward), su richiesta di Devis di avere tutto allineato su `main`.

## 2026-12-17 19:50 – feat/invite-link-only (inviti senza email)
- **Perché**: il candidato non ha account e nessuna email viene spedita, quindi chiedere l'email per generare il link era incoerente (segnalato da Devis provando la demo).
- **File**:
  - `backend/src/routes/positions.js`: `POST /positions/:id/invites` accetta `{ count: 1-50, expires_in_h? }` → N link anonimi (`email = ''`, la colonna è NOT NULL: nessuna migrazione). `{ emails }` resta accettato per compatibilità, con le stesse regole di prima.
  - `frontend/src/api/client.ts`: `createInvites(positionId, { count })` (mock aggiornato).
  - `frontend/src/components/PositionCard.tsx`: campo "quanti link" al posto delle email, riga di spiegazione, link numerati "Link 1…N", "Copia tutti" copia solo i link; in classifica senza nome e senza email → "Non ancora iniziato", l'email compare solo se c'è.
  - `backend/scripts/seed-demo.js`: tentativi demo senza email; `backend/scripts/e2e.js`: inviti con `count` (+ `count: 0` → 400); `DEMO.md` e `docs/mockup/` aggiornati.
- **Verifiche**: `tsc`, `oxlint` (2 warning noti), `npm run check`, E2E tutto ok; screenshot della dashboard rigenerato.
- **Impatti su altri agenti**: **Mike**, contratto in `LINEUP.md` da aggiornare: body inviti `{ count, expires_in_h? }` (oppure `{ emails }`), risposta `{ email, link }[]` con `email: ''` per i link anonimi; `ResultRow.email` può essere `''`.
- **Push**: `feat/invite-link-only` pushato e unito in `main` (fast-forward) su richiesta di Devis.

## 2026-12-17 21:30 – fix/hardening (correzioni dal pentest)
- **Perché**: pentest autorizzato sull'app in locale (resoconto sul Desktop di Devis, fuori repo): 0 critiche/alte, 2 medie, 3 basse.
- **File**:
  - `backend/src/lib/rateLimit.js` (nuovo): limite per IP a finestra fissa, in memoria, risposta 429 con `Retry-After`.
  - `backend/src/index.js`: header `nosniff`, `Referrer-Policy`, `X-Frame-Options`; rate limit su `/certificates` (30/min per IP, M2: codice di soli 3 byte enumerabile); `POST /energy/cloud` ora richiede login + 20/min (M1: chiunque in rete cambiava lo stato energia di tutti, e quindi la CO₂ registrata).
  - `backend/src/routes/positions.js`: `ownPosition` scarta id non uuid → 404 invece di 500 (B3).
  - `backend/public/energy-panel.html`: campo per il JWT, usato solo per la nuvola.
  - `backend/scripts/e2e.js`: la nuvola usa il token del datore di prova, + controllo 401 senza login. `DEMO.md` aggiornato.
- **Decisioni**: niente nuove dipendenze (no helmet, no express-rate-limit). Formato `CLD-AAAA-XXXXXX` lasciato com'è per non toccare la pagina certificato: basta il rate limit. `GET /energy` resta pubblico.
- **Verifiche**: `npm run check` ok; E2E tutto ok (nuovo controllo 401); probe pentest rilanciati: nuvola senza login 401, id malformato 404, 31ª richiesta certificati → 429, header presenti.
- **Impatti su altri agenti**:
  - **Mike**: contratto in `LINEUP.md`: `POST /energy/cloud` non è più pubblico (serve `Authorization: Bearer`). Il tuo pannello `/energy/panel` ora ha un campo per il token. `feat/landing-app` si unisce a questo senza conflitti (controllato).
  - Nessun cambio a schema DB, `shared/types.ts` o frontend.
- **Aperto**: CSP/HSTS quando si va in HTTPS; codice certificato più lungo se si va in produzione.
- **Push**: `fix/hardening` pushato e unito in `main` (fast-forward).

## 2026-12-17 22:10 – fix/invite-link-lan (link d'invito che funzionano da altri dispositivi)
- **Problema** (segnalato da Devis): generato il link e passato a un'altra persona, il quiz si faceva ma in classifica non arrivava niente. Nel DB il link risultava mai avviato. Causa: link e chiamate API puntavano a `localhost`, che su un altro dispositivo è il dispositivo stesso. Su un PC con il progetto in modalità mock il quiz gira lo stesso, ma non salva nulla.
- **File**:
  - `frontend/vite.config.ts`: proxy `/api` → backend (`backend:3001` in Docker, `localhost:3001` fuori; https se ci sono i certificati mkcert).
  - `frontend/src/api/client.ts`: le chiamate passano sempre da `/api` (stesso indirizzo del frontend). `VITE_API_URL` ora dice solo se c'è un backend (assente → mock, come prima).
  - `frontend/src/components/PositionCard.tsx`: i link generati usano l'indirizzo da cui è aperta la dashboard.
  - `frontend/src/pages/Player.tsx`: avviso visibile in modalità mock ("le risposte non vengono salvate").
  - `README.md`, `DEMO.md`: da altri dispositivi basta aprire `http://<ip-del-PC>:5173`; niente più `CORS_ORIGIN`/`VITE_API_URL` da cambiare.
- **Verifiche**: `tsc`, lint (nessun warning nuovo), `vite build`. Browser headless dall'IP di rete del PC: login, genera link (usa l'IP), quiz completo, risultato in classifica. Tentativi di prova cancellati.
- **Impatti su altri agenti**:
  - **Mike / Lorenzo**: nessuna variabile da cambiare; con `VITE_USE_MOCKS=true` il Player ora lo dice. In `LINEUP.md`: il frontend chiama l'API da `/api` (proxy vite); in produzione lo stesso percorso va mappato dal reverse proxy.
  - Nessun cambio a backend, schema DB o `shared/types.ts`.
- **Aperto**: la copia negli appunti su `http://<ip>` (non HTTPS) può non funzionare nei browser: resta la selezione manuale del link, già gestita.
- **Push**: `fix/invite-link-lan` pushato e unito in `main` (fast-forward).

## 2026-12-17 22:30 – LINEUP.md aggiornato (su richiesta di Devis)
- **Perché**: Devis ha chiesto di allineare `LINEUP.md` a ciò che è già su `main`. Eccezione a D22 decisa dallo sviluppatore: Mike può rivedere o correggere.
- **File**: `LINEUP.md`.
- **Cosa ho integrato**: nuove decisioni D28 (inviti senza email), D29 (demo: seed demo, e2e, `DEMO_PASSWORD`, home `/`), D30 (correzioni del pentest), D31 (proxy `/api`, link da altri dispositivi), D32 (Boost, dal TOLINE di Mike); D27 aggiornata (nuvola con login, DB energia locale). Regole inviti (`count`) e codici Boost; struttura repo; contratto API (inviti, `/positions/:id/requests`, Boost/colloqui/messaggi, `/energy/history`, nuvola con login, base `/api`); branch e stato (tutti i merge fino a `fix/invite-link-lan`); punti aperti (sicurezza in produzione, prezzo d'asta, consegna).
- **Impatti su altri agenti**: nessun cambio di codice. **Mike**: controlla in particolare D32 e le righe Boost del contratto, riassunte dal tuo TOLINE.
- **Push**: unito in `main` senza conflitti.

## 2026-12-17 22:50 – fix/copy-tab-switch (pulsante Copia, colonna "Cambi scheda")
- **Problema** (segnalato da Devis): il pulsante "Copia" dei link non funzionava; la colonna "Cambi scheda" non era chiara.
- **Causa della copia**: aperta da `http://<ip-del-PC>:5173` la pagina non è un contesto sicuro, quindi il browser non offre la Clipboard API.
- **File**: `frontend/src/components/PositionCard.tsx`.
  - Copia: Clipboard API se il contesto è sicuro, altrimenti copia da un campo nascosto (`execCommand`, `ponytail:` → con HTTPS resta solo la via moderna).
  - Colonna rinominata "Uscite dal test" con spiegazione al passaggio del mouse; valori "nessuna" / "1 volta" / "N volte", "⚠" da 3 in su, "–" per chi non ha iniziato; riga di spiegazione sotto la classifica (non cambia il punteggio).
- **Verifiche**: `tsc`, lint (nessun warning nuovo), `vite build`. Browser headless da `http://<ip>` (contesto non sicuro): click sul pulsante → "Copiato", negli appunti c'è il link esatto. Classifica controllata con i dati demo. Link di prova cancellati.
- **Impatti su altri agenti**: nessuno (solo frontend, nessun cambio di API o tipi).
- **Push**: `fix/copy-tab-switch` pushato e unito in `main` (fast-forward).

## 2026-12-17 23:20 – feat/solo-supabase (tutti sul database vero, via la prova da 0 €)
- **Perché** (decisione di Devis): Lorenzo vedeva un catalogo diverso perché il suo frontend usava i dati finti. Da ora tutti devono vedere lo stesso database Supabase; il pacchetto da 0 € va tolto dal catalogo.
- **File**:
  - `frontend/src/api/client.ts`: niente più mock, sempre `/api` (backend vero). `frontend/src/mocks/` cancellata.
  - `frontend/src/pages/Player.tsx`: tolti i rami mock e l'avviso giallo. `Login.tsx`: senza chiavi Supabase spiega cosa mettere nel `.env` (niente più "Entra (mock)"). `RequireAuth.tsx`: senza Supabase non si entra. `lib/supabase.ts`: commento.
  - `backend/scripts/seed.js`: catalogo = 2 pacchetti (PT 299 €, FV 349 €); cancella dal catalogo la "Prova demo – Personal Trainer" se c'è (le copie comprate restano, `source_id` → null).
  - `backend/scripts/seed-demo.js`: la prova rapida (2 min) è ora un test proprio di GreenFit (`ownTest`), così `demo-prova` e la posizione "prova rapida" funzionano come prima.
  - `.env.example` (via `VITE_API_URL` e `VITE_USE_MOCKS`), `README.md`, `DEMO.md`, `LINEUP.md` (D10, D25, struttura).
- **Dati**: lanciati `seed` e `seed:demo` sul Supabase condiviso: catalogo con 2 pacchetti, dati di esempio ripristinati, prova demo solo in GreenFit.
- **Verifiche**: `tsc`, lint (nessun warning nuovo), `vite build`; E2E tutto ok; `GET /attempts/demo-prova` 200; dashboard nel browser: catalogo con 2 pacchetti, nessuno da 0 €.
- **Impatti su altri agenti**:
  - **Mike / Lorenzo**: fate `git pull` e `docker compose up -d --force-recreate frontend`. Nel `.env` servono le chiavi del Supabase condiviso (`SUPABASE_*`, `VITE_SUPABASE_*`); `VITE_USE_MOCKS` e `VITE_API_URL` non servono più. Senza backend il frontend non mostra più dati finti.
  - Nessun cambio a API, schema DB o `shared/types.ts`.
- **Aperto**: admin che non vede le nuove aziende (si attivano da sole se l'ATECO è "pulito") e regola dei pulsanti Acquista: in attesa della scelta di Devis.
- **Push**: `feat/solo-supabase` pushato e unito in `main` (fast-forward).

## 2026-12-17 23:50 – feat/upgrade-revisione (approvazione obbligatoria, passaggio a Platform + Pack)
- **Problemi** (segnalati da Devis): la nuova azienda "Porconare" (ATECO 69.69) era attiva da sola e non compariva mai nel pannello admin; i pulsanti "Acquista" erano bloccati perché il piano era Standard.
- **Decisioni di Devis**: si usano i servizi solo dopo l'approvazione (D33); il catalogo resta per Platform + Pack, con un pulsante per passarci se non ce l'hai (D34).
- **File**:
  - `backend/src/config/ateco.js`: senza regola di blocco → `pending_review` (prima `active`).
  - `backend/src/routes/companies.js`: `POST /companies/me/upgrade` (datore attivo; 409 se già Platform + Pack; `ponytail:` pagamento simulato, niente downgrade).
  - `backend/scripts/seed-demo.js`: `approved: true` per le aziende demo attive. `backend/scripts/e2e.js`: iscrizione → in revisione, 403 sui servizi, approvazione, passaggio di piano (200, poi 409), acquisto dopo il passaggio (201).
  - `frontend/src/api/client.ts` (`upgradePlan`), `pages/Dashboard.tsx` (riquadro con «Passa a Platform + Pack» solo se il piano non c'è), `pages/Admin.tsx` (aggiornamento ogni 10 s, al ritorno sulla scheda e con «Aggiorna»), `pages/Login.tsx` (testo "in revisione" valido per tutti).
  - `LINEUP.md` (D33, D34, screening, contratto), `DEMO.md`.
- **Verifiche**: `npm run check`, `tsc`, lint (nessun warning nuovo); E2E tutto ok; browser: azienda Standard → pulsante visibile e Acquista bloccato → dopo il passaggio pulsante sparito (anche ricaricando) e Acquista attivo; pannello admin aperto → un'azienda iscritta dopo compare da sola. Dati di prova cancellati.
- **Impatti su altri agenti**: **Mike**: regola di screening cambiata (tutte in revisione) e nuovo endpoint; `CLAUDE.md` dice ancora "altrimenti active" (vale `LINEUP.md`). Nessun cambio a schema DB o `shared/types.ts`.
- **Aperto**: le aziende già attive prima del cambio (es. "Porconare") restano attive. Il pannello admin ha Approva/Rifiuta solo per quelle in revisione: per revocarne una serve un pulsante nel filtro "Attive" (l'API `PATCH /admin/companies/:id` lo permette già).
- **Push**: `feat/upgrade-revisione` pushato e unito in `main` (fast-forward).

## 2026-12-18 00:15 – fix/upgrade-popup (popup al posto dell'alert)
- **Perché** (richiesta di Devis): la conferma del passaggio a Platform + Pack usava il `confirm()` del browser.
- **File**: `frontend/src/pages/Dashboard.tsx`: popup con `<dialog>` nativo (`showModal`: focus, Esc e sfondo scuro li gestisce il browser), titolo, cosa sblocca, avviso "pagamento simulato", «Annulla» / «Conferma e attiva» (diventa «Attivazione…» durante la chiamata), errori mostrati nel popup.
- **Verifiche**: `tsc`, lint (nessun warning nuovo). Browser con un'azienda Standard di prova: il popup si apre e nessun alert nativo compare; «Annulla» chiude senza cambiare piano; «Conferma e attiva» chiude il popup, il pulsante sparisce e «Acquista» si attiva. Dati di prova cancellati.
- **Impatti su altri agenti**: nessuno.
- **Push**: `fix/upgrade-popup` pushato e unito in `main` (fast-forward).

## 2026-12-18 01:30 – feat/giro-aziendale (builder test con video, boost personalizzati)
- **Richiesta di Devis**: verificare il giro completo dell'azienda (registrazione, boost personalizzato con domande e video, acquisto dei nostri pacchetti) e aggiungere ciò che manca.
- **Cosa mancava**: interfaccia per creare un test (esisteva solo `POST /tests`), caricamento dei video (nessun endpoint, bucket `media` vuoto), test propri non accettabili come boost.
- **File**:
  - `backend/src/routes/media.js` (nuovo): `POST /media` (upload WebM/MP4 max 50 MB nel bucket privato `media/<company_id>/<uuid>`, solo piani con video, 415/403) e `GET /media/url` (anteprima firmata solo dei propri file).
  - `backend/src/index.js`: router `media`; gestore errori finale in JSON (413 file troppo grande, 400 JSON non valido) invece della pagina HTML di Express.
  - `backend/src/routes/tests.js`: `media` deve essere un URL http(s) o un file della cartella dell'azienda (**sicurezza**: senza questo controllo un'azienda poteva far firmare i video di un'altra).
  - `backend/src/routes/positions.js`: `accepted_boosts` accetta anche i test propri.
  - `frontend/src/components/TestBuilder.tsx` (nuovo): titolo, settore, minuti, soglia; domande mc / vero-falso / video_mc / video_spot (tipi video solo coi piani Platform); opzioni dinamiche con quella corretta; upload con anteprima; per `video_spot` «Usa questo istante come errore» dal video + tolleranza.
  - `frontend/src/api/client.ts`: `uploadVideo`, `videoUrl`; `call` manda i file così come sono (timeout 3 min).
  - `frontend/src/pages/Dashboard.tsx`: sezione «I tuoi test (boost personalizzati)» con elenco e builder; boost accettati = catalogo + test propri «(tuo)».
  - `backend/scripts/e2e.js`: upload (201, 415, 403 Standard), anteprima propria/altrui, test con video altrui → 400, test personalizzato, posizione con boost proprio; pulizia dei video caricati. `LINEUP.md` (D35, contratto), `DEMO.md`.
- **Verifiche**: `npm run check`, `tsc`, lint (nessun warning nuovo), `vite build`, E2E tutto ok. **Browser, tutto dall'interfaccia (8/8)**: registrazione → in revisione → l'admin approva → dashboard → passaggio a Platform + Pack (popup) → acquisto FV → test con mc + vero/falso + video caricato (secondo preso dal video) → posizione col test accettato come boost → link → il candidato vede il video e consegna → risultato in classifica. Dati di prova e video cancellati.
- **Decisioni**: copie del catalogo riconosciute dal titolo come D20 (`ponytail:`; `source_id` non è nei tipi condivisi). Limite 50 MB = piano gratuito di Supabase Storage. Nessuna modifica a schema DB o `shared/types.ts`.
- **Impatti su altri agenti**: **Mike**: nuove rotte `media`, gestore errori JSON in `index.js`, controllo `media` in `POST /tests`, `accepted_boosts` con test propri. **Lorenzo**: il Player non cambia (i video caricati arrivano già come signed URL).
- **Aperto**: modifica/eliminazione dei test e dei video (oggi solo creazione); video caricati e poi non usati restano nel bucket.
- **Push**: `feat/giro-aziendale` pushato con merge request verso `main` (non unito: da rivedere).

## 2026-12-18 02:20 – feat/giro-aziendale: modifica ed eliminazione dei test
- **Richiesta di Devis**: aggiungere modifica ed eliminazione dei test, poi fare il merge.
- **File**:
  - `backend/src/routes/tests.js`: regole comuni (`checkBody`) per creazione e modifica; `PATCH /tests/:id` (solo test propri; 409 se un candidato l'ha già iniziato); `DELETE /tests/:id` (solo test propri; 409 se una posizione lo usa come test o boost, elencandole); `pruneMedia` cancella dal bucket i video non più usati (quelli tolti subito, quelli caricati e mai salvati dopo 2 ore, così un builder aperto non perde il video appena caricato).
  - `frontend/src/components/TestBuilder.tsx`: modalità modifica (`initial`): domande precaricate con lo stesso id, anteprime nuove dei video salvati, «Annulla» / «Salva le modifiche».
  - `frontend/src/pages/Dashboard.tsx`: «Modifica» (builder sotto il test) ed «Elimina» (popup di conferma con l'errore 409 dentro) per ogni test proprio. `frontend/src/api/client.ts`: `updateTest`, `deleteTest`.
  - `backend/scripts/e2e.js`: modifica (200), modifica del test altrui (404), eliminazione di un test usato (409), eliminazione con cancellazione del suo video e senza toccare gli altri, modifica di un test già svolto (409). `LINEUP.md` (D36, contratto), `DEMO.md`.
- **Verifiche**: `npm run check`, `tsc`, lint (nessun warning nuovo), E2E tutto ok. Browser, giro completo dall'interfaccia: i passi 1-8 di prima + modifica con anteprima del video salvato, eliminazione bloccata dal popup (usato da «Pos giro …»), modifica bloccata dopo il test del candidato, eliminazione di un test libero. Dati e video di prova cancellati (bucket vuoto).
- **Impatti su altri agenti**: **Mike**: nuove rotte `PATCH`/`DELETE /tests/:id`. Nessun cambio a schema DB o `shared/types.ts`.
- **Push**: `feat/giro-aziendale` (MR !6) unito in `main` su richiesta di Devis.

## 2026-12-18 02:50 – fix/builder-http (dashboard vuota aperta dall'IP)
- **Problema** (segnalato da Devis): `http://10.160.16.37:5173/dashboard` mostrava una pagina vuota.
- **Causa**: il builder dei test usava `crypto.randomUUID()`, che il browser offre solo in contesto sicuro (HTTPS o `localhost`). Da `http://<ip>` lanciava un errore e React smontava tutta la pagina. Le prove precedenti erano su `localhost`, per questo non era emerso.
- **File**: `frontend/src/components/TestBuilder.tsx`: chiave delle bozze con un contatore. Controllato che nel frontend non ci siano altre API solo-HTTPS non protette (la copia negli appunti era già gestita).
- **Verifiche**: `tsc`, lint (nessun warning nuovo); browser da `http://10.160.16.37:5173`: login GreenFit → dashboard completa, nessun errore in console né risposte ≥ 400.
- **Impatti su altri agenti**: nessuno. Regola utile per tutti: niente `crypto.randomUUID` / `navigator.clipboard` senza alternativa, perché la demo si apre anche da `http://<ip>`.
- **Push**: `fix/builder-http` pushato e unito in `main` (fast-forward).


## 2026-12-18 – pacchetto catalogo «Barista caffetteria»
- **Compito** (richiesto da Devis): 6 domande semplici (solo `mc`/`tf`, niente video) per una caffetteria.
- **File**: `backend/scripts/seed.js`: nuovo test di catalogo «Barista caffetteria – Basi del servizio» (Ristorazione, 149 €, 300 s, soglia 60): espresso, cappuccino, latte, allergie, lancia vapore, macinatura.
- **Verifiche**: `validateTest` OK su tutti i test del catalogo.
- **Impatti su altri agenti**: nessun cambio a schema o API. Il test entra nel Supabase condiviso solo dopo `npm run seed` (idempotente): **non ancora eseguito**.
- **Push**: commit diretto su `main` (GitHub).

## 2026-12-18 – fix grafici, energia nel pannello admin, pentest
- **Pulsanti «Boost ottenuto!»** (`frontend/src/pages/Player.tsx`): «Accedi per aggiungerlo al profilo» / «Aggiungi al mio profilo» erano un `<a>` inline fuori dalla colonna → si sovrapponevano a «Vedi certificato». Spostati dentro la colonna `flex-col gap-3`.
- **Grafico energia**: riempie tutta la larghezza (`preserveAspectRatio="none"`), area gialla piena. Curva FV simulata più dinamica e deterministica (`pvAt`, nuvole) in `backend/src/lib/energy.js`; `/energy/history` riempie le ore senza letture con la stessa curva (`historyFilled`, solo demo).
- **Pannello energia spostato in `/admin`**: nuovo `frontend/src/components/EnergyPanel.tsx`, usato in `Admin.tsx`; tolto da `Dashboard.tsx`. `DEMO.md` aggiornato (la nuvola si mostra dall'admin).
- **Pentest 18/12**: report fuori repo `C:\Users\l0rd\Desktop\pentest-clauders-2026-12-18.md`. Aperti: A1 (alta) claim del Boost col solo token, A2 (media) email non verificata usata come identità (autoconfirm attivo su Supabase), A3 (bassa) media del catalogo firmati per tutti. Non ancora corretti.
- **Verifiche**: `npm run check`, `tsc`, lint (nessun warning nuovo), browser da `http://10.160.16.37:5173` (admin con grafico, dashboard senza energia, nessun errore console). Dati di prova cancellati.
- **Impatti su altri agenti**: **Mike**: toccati `Player.tsx`, `Dashboard.tsx`, `Admin.tsx`; nessun cambio a schema DB o API (stessa forma di `/energy/history`). In demo l'energia si mostra loggati come admin.
- **Push**: commit diretto su `main` (GitHub).

## 2026-12-18 – admin: disattiva, ordine di ingresso, ricerca
- **File**: `backend/src/routes/admin.js`: `PATCH /admin/companies/:id` accetta anche `pending_review` (= disattivazione, riattivabile con «Approva»); lista ordinata `created_at` + `name` (ordine stabile). `frontend/src/pages/Admin.tsx`: pulsante «Disattiva» sulle aziende attive con popup `<dialog>` personalizzato; barra di ricerca (nome, P.IVA, ATECO) su tutte le liste.
- **Decisione**: niente nuovo stato `disabled` (servirebbe una migration sul DB condiviso): la disattivata torna in revisione, sparisce dagli annunci e non crea posizioni/inviti.
- **Verifiche**: `npm run check`, `tsc`, lint (nessun warning nuovo); API su azienda temporanea (disattiva 200 → posizione 403, status non valido 400, non admin 403, riapprova 200); browser: popup, Annulla, conferma, ricerca. Dati di prova cancellati.
- **Impatti su altri agenti**: **Mike**: contratto `PATCH /admin/companies/:id` allargato a `pending_review`. Nel DB condiviso ci sono aziende di prova attive («fwfw», «Porconare», «aaa», «ciao») da disattivare prima della demo.
- **Push**: commit diretto su `main` (GitHub).

## 2026-12-18 – logo come icona di tutte le pagine
- **File**: `frontend/public/favicon.png` (256 px) e `apple-touch-icon.png` (180 px), ritagliati dal `Logo.png` di Devis (5000×5000, sfondo bianco mantenuto: si vede anche sulle schede scure). `frontend/index.html` le usa (tutta l'app SPA); tolto `favicon.svg` (non più usato). `backend/public/energy-panel.html`: icona inline in base64 (servito dal backend, non da vite). `docs/*.html`: link relativo `../frontend/public/favicon.png`.
- **Verifiche**: icone servite 200 `image/png` da `http://10.160.16.37:5173`, pannello energia con icona, `vite build` copia le icone in `dist`.
- **Impatti su altri agenti**: nessuno (solo asset e `<head>`).
- **Push**: commit diretto su `main` (GitHub).

## 2026-12-18 – README con descrizione della startup
- **File**: `README.md`: in cima slogan, problema, soluzione, identità green, modello di business (piani e prezzi), mercato e numeri, squadra; numeri presi da `docs/pitch.md` e `docs/business-plan.md`. La parte tecnica resta invariata sotto «Per sviluppatori».
- **Impatti su altri agenti**: nessuno. Se cambiano prezzi o numeri del business plan, aggiornare anche il README.
- **Push**: commit diretto su `main` (GitHub).

## 2026-12-18 – profilo e sidebar nello stile del mockup
- **File**: `frontend/src/components/app/Sidebar.tsx` (nuovo), `frontend/src/components/app/tabs.ts` (nuovo, voci di menu condivise), `TabBar.tsx` (solo mobile), `AppLayout.tsx` (sidebar + margine desktop), `pages/app/Profilo.tsx`.
- **Decisioni**: sidebar "Menu principale" su tutte le pagine `/app` da md in su (il menu è condiviso); mobile invariato con la tab bar. Profilo: titolo, riquadro con avatar/nome/email/Curriculum, card Boosts e Colloqui affiancate, Posizione con mappa e cerchio. Matita e Curriculum mostrano "disponibile presto" (funzioni inesistenti); selettore raggio solo visivo (ponytail). Esci e recupero certificati mantenuti.
- **Impatti**: nessun cambio API/DB. Tocca codice di Mike (TabBar, AppLayout, Profilo).
- **Aperto**: foto profilo reale, curriculum, raggio collegato agli annunci.
