# CLAUDERS

**Assumi chi sa fare il lavoro, con server che vanno a sole.**

CLAUDERS è la startup green che porta la selezione del personale fuori dai CV: il candidato dimostra cosa sa fare con prove pratiche interattive e a tempo, il datore riceve una classifica oggettiva in pochi minuti. Progetto della squadra CLAUDERS (IIS "Marconi Pieralisi", Jesi) per l'hackathon CLAUDERS 2026, identità assegnata: **GREEN**.

## Il problema
- CV e colloqui mostrano cosa una persona *dice* di saper fare, non cosa *sa fare*.
- I test online esistenti sono pensati per programmatori e impiegati, non per i mestieri pratici: un personal trainer impreparato significa un cliente infortunato, un installatore impreparato un impianto pericoloso.
- Le aziende attente all'ambiente non trovano un fornitore HR coerente con i loro valori.

## La soluzione
Il datore crea una posizione e manda un link; il candidato svolge il test dal telefono, senza installare nulla; il datore vede la classifica.
- **"Ferma il video sull'errore"**: il candidato guarda un lavoro vero (uno squat, un cablaggio) e lo mette in pausa nell'istante esatto dell'errore. L'errore si riconosce guardando, non si cerca su Google.
- **Quiz interattivi a scene**: il candidato esplora un ambiente (es. il bancone di un bar) e risponde toccando gli oggetti.
- **Domande con immagini, scelta multipla e vero/falso**, sempre a tempo, con timer deciso dal server.
- **Boost**: chi supera un test ottiene un certificato verificabile e lo usa per candidarsi alle aziende che lo accettano, senza rifare la prova.
- **Anti-copiatura**: soluzioni mai inviate al browser, domande mescolate, un tentativo per link, cambi di scheda conteggiati e mostrati al datore.

## Identità green
1. **Sole**: i server vanno a fotovoltaico con batteria; i lavori pesanti partono solo quando c'è surplus solare (modalità SOLAR → ECO → FAILOVER su cloud 100% rinnovabile).
2. **Clienti scelti**: all'iscrizione lo screening ESG sul codice ATECO rifiuta i settori ad alto impatto (carbone, petrolio e gas, raffinazione); i casi dubbi li valuta una persona.
3. **CO₂ misurata**: per ogni test mostriamo quanta CO₂ è costata, da inserire nel bilancio di sostenibilità del cliente. Il catalogo punta sui green jobs.

## Modello di business
Numeri dal business plan (`docs/business-plan.pdf`, fa fede su tutto il resto). Prezzi IVA esclusa.

| Voce | 2027 | dal 2028 |
|---|---|---|
| **Standard** – quiz a tempo scritti dal datore (scelta multipla, vero/falso, immagini, scene) | 49 €/mese · 490 €/anno | 79 €/mese · 790 €/anno |
| **Pro** – anche domande video, "ferma il video" e pacchetti del catalogo | 59 €/mese · 590 €/anno | 99 €/mese · 990 €/anno |
| Pacchetto selezione su misura (una tantum) | 299 € | 399 € |
| Aggiornamento pacchetto (a chiamata) | 199 € | 249 € |
| Ads in app (offerte di lavoro in evidenza) | variabili a consumo | variabili a consumo |

Annuale = 10 mensilità (due mesi gratis). Al lancio, un mese gratuito di Standard nei primi 6 mesi.

## Mercato e numeri
- **Primi mercati**: palestre (5.000–8.000 in Italia) e installatori di rinnovabili (circa 95.000 imprese); poi agenzie per il lavoro, enti di formazione e PMI. Si parte dalle Marche, poi Centro Italia e nazionale.
- **Piano a 3 anni**: ricavi 34.128 € (2027) → 140.660 € (2028) → 295.696 € (2029); perdita di 3.277 € nel primo anno, utile dal secondo. Fondi 103.000 € (95.000 € di capitale + 8.000 € di bonus green) per un fabbisogno di avvio di 75.604 €; restano 12.479 € di riserva.
- Dettagli e fonti in `docs/business-plan.md`; pitch in `docs/pitch.md`.

## Squadra
Animobono Michele (coordinatore), Guendouz Amira, Borzi Lorenzo, Cesaretti Devis, Ghouzlani Amir, Urbani Alessandro.

---

# Per sviluppatori

Stack: React + Vite + TypeScript + Tailwind (frontend), Node + Express (API), Supabase (Postgres + RLS, Auth, Storage), Docker Compose. Architettura in `docs/architettura.md`.
Analisi completa in `CLAUDE.md`, decisioni, contratto API e assegnazioni in `LINEUP.md`.

## Requisiti
Node 24, npm, Docker Desktop (per l'ambiente condiviso), un progetto Supabase cloud.

## Setup locale (senza Docker)
1. `copy .env.example .env` e compila le chiavi.
2. (opzionale) `scripts/certs.ps1` per HTTPS locale con mkcert.
3. Applica dal SQL editor di Supabase, in ordine, i file in `supabase/migrations/` (001, 002, 003, ...).
   Poi carica il catalogo: `cd backend && npm run seed` (o `docker compose exec backend npm run seed`).
4. `cd backend && npm install && npm run dev` (porta 3001)
5. `cd frontend && npm install && npm run dev` (porta 5173; serve il backend: non ci sono più dati finti)

## Ambiente condiviso Docker
Stesso ambiente di sviluppo per tutti (hot reload). Il DB è **un solo progetto Supabase cloud** condiviso: niente Postgres locale.

- **Requisiti**: Docker Desktop in esecuzione.
- **Primo avvio**: `scripts/dev.ps1` (crea `.env` da `.env.example` se manca, poi `docker compose up --build`).
- **`.env`**: le chiavi Supabase le passa il coordinatore su canale privato. Mai su git.
- **Da altri PC o telefoni**: apri `http(s)://<ip-del-PC>:5173` (stessa rete; se non risponde, consenti la porta 5173 nel firewall di Windows). Il frontend chiama l'API dal proxy `/api` di vite, quindi non serve toccare `CORS_ORIGIN` né `VITE_API_URL`. Per mandare un link d'invito a un altro dispositivo, apri la dashboard da `http://<ip-del-PC>:5173`: i link generati useranno quell'indirizzo.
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
