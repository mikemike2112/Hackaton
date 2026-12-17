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
