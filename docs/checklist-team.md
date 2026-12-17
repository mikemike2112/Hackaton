# CLAUDERS – Checklist di progetto

Piattaforma green di selezione del personale. Documento condiviso con tutto il team: spuntare le voci completate.
Fonti: CLAUDE.md (architettura e implementazione) e brief-business-plan.md.

# 1. SVILUPPO

## 1.1 Primo commit (tutti insieme, su `main`, prima di dividersi)
- [x] Creare la repo su GitLab (git.iisve.it) e aggiungere i membri
- [x] Struttura cartelle: `frontend/` (Vite + React + TS + Tailwind), `backend/` (Node + Express/Fastify), `supabase/migrations/`, `shared/`
- [x] `.gitignore` (node_modules, .env, certificati), `.env.example` con tutte le variabili
- [x] Migrazione `001_init.sql`: 5 tabelle (companies, tests, positions, attempts, energy_readings), indici, RLS (+ `002_grants.sql`)
- [x] `shared/types.ts`: tipi di Test, Question (mc, tf, video_mc, video_spot), Attempt, EnergyState
- [x] Contratto API (tabella endpoint di CLAUDE.md) scritto in `LINEUP.md`: da qui ognuno lavora in parallelo
- [x] Mock JSON delle risposte API in `frontend/src/mocks/`: il frontend parte senza aspettare il backend
- [ ] Certificati HTTPS locali con mkcert — facoltativo: di default si usa HTTP
- [x] `LINEUP.md` con obiettivo, architettura, coordinatore e assegnazione dei branch
- [x] Progetto Supabase creato; chiavi solo in `.env` (service_role solo nel backend)
- [x] ~~Proteggere `main`~~ — non usato: regola per convenzione (solo merge request o merge del coordinatore)

## 1.2 Branch (dopo il primo commit)
Regola: un branch per area, merge request piccole e frequenti su `main`, rebase su `main` almeno ogni 2-3 ore. Nessuno modifica lo schema DB o `shared/types.ts` senza avvisare gli altri.

**Sviluppatore 1 – Backend**
- [x] `feat/api-companies`: iscrizione azienda, screening ATECO (block/review/active), verifica JWT Supabase — fatto e su `main`
- [x] `feat/api-tests`: lista/creazione test con gating per piano, acquisto pacchetto = copia del test del catalogo, posizioni, inviti con token — fatto e su `main`
- [x] `feat/api-attempts`: start (deadline dal server), salvataggio risposta atomico con controllo timer, submit, punteggio lato server (incluso `video_spot` con tolleranza), rimozione delle risposte corrette verso il candidato, classifica — fatto e su `main`

**Sviluppatore 2 – Frontend datore**
- [x] `feat/fe-auth`: login/registrazione, form iscrizione azienda con messaggio di rifiuto ATECO — fatto e su `main`
- [x] `feat/fe-dashboard`: posizioni, catalogo pacchetti, generazione link d'invito, classifica candidati (punteggio, tempi, cambi scheda, CO₂); catalogo: "Già acquistato" + pulsante disattivato se esiste un test proprio con lo stesso titolo (D20)
- [x] `feat/fe-admin`: lista aziende `pending_review` con approva/rifiuta — fatto e su `main` (MR !4)

**Sviluppatore 3 – Frontend candidato + energia**
- [ ] `feat/fe-player`: pagina `/t/:token`, intro, countdown, domande mc/tf/video_mc, salvataggio a ogni risposta, chiusura automatica alla scadenza, conteggio cambi scheda
- [ ] `feat/video-spot`: player che registra il secondo in cui il candidato mette in pausa
- [x] `feat/energy`: inverter simulato (curva solare), scheduler SOLAR/ECO/FAILOVER, endpoint `/energy`, widget dashboard energia con pulsante "nuvola", calcolo `energy_wh` e `co2_g` per tentativo — fatto e su `main` (simulato al volo, D27; pannello di prova `/energy/panel`)

**Condiviso (chi finisce prima)**
- [x] `feat/certificates`: certificato HTML per chi supera il test (D24), verifica pubblica su `/cert/:code` — fatto e su `main`
- [x] `feat/seed`: pacchetti Personal Trainer e Installatore fotovoltaico (domande jsonb + video WebM leggeri), un'azienda accettata e una rifiutata per la demo
- [x] `chore/docker`: docker-compose per avviare tutto con un comando — fatto nel commit iniziale (hot reload, `scripts\dev.ps1`)

## 1.3 Integrazione e qualità
- [ ] Sostituire i mock del frontend con le chiamate reali
- [ ] Test end-to-end del flusso demo completo (vedi 1.4) almeno 3 volte
- [ ] Verificare che nessuna risposta corretta compaia nella rete del browser del candidato
- [ ] Verificare il rifiuto delle risposte dopo la deadline
- [ ] Verificare la RLS: un'azienda non vede i dati di un'altra
- [x] Nessun segreto nella repo (controllare la cronologia dei commit)
- [x] README con istruzioni di avvio

## 1.4 Flusso demo (deve funzionare dall'inizio alla fine)
- [ ] Un'azienda si iscrive e viene accettata; una di settore inquinante viene rifiutata
- [ ] Il datore crea una posizione con il pacchetto PT o Fotovoltaico
- [ ] Genera il link; il candidato fa il quiz video a tempo (incluso "ferma il video sull'errore")
- [ ] Il datore vede classifica e CO₂ per test
- [ ] Dashboard energia: passaggio SOLAR → ECO → FAILOVER con il pulsante "nuvola"

## 1.5 Materiale tecnico da consegnare
- [ ] Diagramma dell'architettura software (da CLAUDE.md, sezione 3)
- [x] Schema del database — `docs/schema-concettuale-db.png` (E-R concettuale)
- [ ] Mockup dell'interfaccia: dashboard datore, player candidato, dashboard energia, iscrizione azienda
- [ ] Codice su GitLab con tutti i branch integrati in `main`

# 2. BUSINESS PLAN

- [ ] Executive summary: la piattaforma in una frase + identità green
- [ ] Problema: CV e colloqui non mostrano cosa sa fare il candidato; strumenti esistenti pensati per ruoli IT/ufficio; nessun fornitore HR coerente con obiettivi ESG
- [ ] Soluzione: test interattivi a tempo, video "trova l'errore", classifica oggettiva
- [ ] Identità green: fotovoltaico, screening clienti per ATECO, CO₂ per test, catalogo green jobs
- [ ] Offerta e prezzi: Standard (39–49 €/mese), Piattaforma (129–149 €/mese), pacchetti (299–499 € una tantum) – **da validare**
- [ ] Opzioni di prezzo: sconto annuale, sconto aziende certificate (B Corp, ISO 14001), prezzo a candidato
- [ ] Fonti di ricavo: abbonamenti, pacchetti, pacchetti su misura, marketplace futuro con commissione
- [ ] Clienti target: palestre e catene fitness, installatori FV; poi agenzie per il lavoro, enti di formazione, PMI
- [ ] Mercato: dimensione del mercato HR tech / recruiting in Italia (cercare fonti)
- [ ] Strategia commerciale: prova gratuita, accordi con associazioni di categoria, LinkedIn, fiere green, lancio Marche → Centro Italia → nazionale
- [ ] Concorrenza: TestGorilla, HackerRank, Codility, valutazione tradizionale; tabella di confronto con la nostra differenza
- [ ] Costi: impianto FV + batteria + mini-server (5–10k €), cloud e storage (50–300 €/mese), video per pacchetto (2–4k €), sviluppo, marketing, legale/GDPR
- [ ] Piano economico a 3 anni: ricavi previsti, costi, punto di pareggio
- [ ] Uso del capitale: 100.000 € meno il prezzo d'asta, ripartito per voce
- [ ] Rischi e mitigazioni: costo contenuti, poco sole (failover), mercato ridotto dallo screening, privacy candidati
- [ ] KPI: aziende attive, pacchetti venduti, test al mese, % energia da FV, CO₂ per test, churn, conversione prova → abbonamento
- [ ] Team: ruoli dei 6 membri
- [ ] Revisione finale delle cifre e coerenza con il pitch

# 3. PITCH

## 3.1 Pitch business (5 min)
- [ ] Apertura d'impatto: il problema delle assunzioni sbagliate nei mestieri pratici
- [ ] Soluzione in una frase, comprensibile da chiunque ("Avete capito cosa fanno?")
- [ ] Identità green: sole, clienti selezionati, CO₂ misurata
- [ ] Perché è innovativo: video "trova l'errore", server che si adattano all'energia disponibile
- [ ] Modello di business e prezzi
- [ ] Mercato, clienti target e strategia di lancio
- [ ] Perché si guadagna: numeri chiave del piano economico
- [ ] Attinenza alla traccia: prove pratiche e sfide interattive, settori non informatici
- [ ] Chiusura memorabile
- [ ] Policy clienti presentata come criterio ATECO/ESG, senza nominare aziende reali

## 3.2 Parte tecnica (5 min)
- [ ] Diagramma dell'architettura
- [ ] Scelte tecnologiche e perché (React, API Node, Supabase, RLS)
- [ ] Sicurezza: timer deciso dal server, risposte corrette mai al client, JWT, RLS
- [ ] Scalabilità: API stateless, CDN, failover cloud
- [ ] Livello energia: modalità SOLAR / ECO / FAILOVER
- [ ] Demo dal vivo del flusso (vedi 1.4)
- [ ] Video registrato della demo come riserva se qualcosa non funziona

## 3.3 Domande (5 min)
- [ ] Preparare risposte a: come si evita che il candidato copi? cosa succede senza sole? come scegliete i clienti? chi produce i video? quanto costa produrre un pacchetto? come scala con 1.000 aziende? GDPR?
- [ ] Decidere chi risponde a cosa (business / tecnico)

## 3.4 Preparazione
- [ ] Slide pronte e coerenti con il business plan
- [ ] Divisione dei ruoli sul palco
- [ ] Almeno 2 prove complete cronometrate (15 min totali)
- [ ] PC della demo pronto: servizi avviati, dati di seed caricati, connessione verificata
