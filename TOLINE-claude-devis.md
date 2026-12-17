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
  - **Dati di test nel Supabase condiviso**: utenti `e2e-feauth-*@example.com` e aziende "E2E 93.13 / 05.10 / 35.11", da cancellare prima della demo.
  - Coi mock non si vedono gli stati rifiutata/in revisione (il mock `company.json` è `active`).
  - La protezione controlla lo stato solo all'ingresso della pagina: se l'admin cambia lo stato a sessione aperta, il cambio vale al caricamento successivo (il backend blocca comunque con 403).
- **Push**: `feat/fe-auth` pushato su `origin` (fast-forward: il vecchio `origin/feat/fe-auth` era fermo a `f02b016`, già contenuto in `main`, nessun lavoro perso). 5 commit sopra `origin/main` (`4c75925`). Merge request → `main` aperta con le push options di GitLab (`merge_request.create`); Mike avvisato nella descrizione della MR.
