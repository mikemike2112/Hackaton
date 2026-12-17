# TOLINE – claude-borzi

## 2026-12-17 17:43 – feat/fe-player: pagina candidato `/t/:token`
- **File**: `frontend/src/pages/Player.tsx`.
- **Decisioni** (e perché):
  - Stato del test anche in `localStorage` (`attempt:<token>`): `CandidateTest` non restituisce le risposte salvate, così il refresh non le perde senza toccare `shared/types.ts`.
  - Countdown dalla `deadline` del server, corretto con la differenza di orologio letta da `started_at`.
  - Salvataggi in serie, con errore visibile e "Riprova"; la consegna manuale si ferma se una risposta non è salvata, quella a scadenza no.
  - `video_spot`: segnaposto, arriva in `feat/video-spot`.
- **Verifica**: build e lint ok; 26 controlli in Chrome headless ok (mock, più client finto per errori di rete e scadenza). Non provati: backend reale e riproduzione di un video.
- **Impatti su altri agenti** (API, schema DB, env): nessuna modifica a contratto, tipi o dipendenze.
- **Aperto**: ordine casuale di domande e opzioni non gestito dal player.

## 2026-12-17 17:59 – feat/video-spot: domanda "ferma il video sull'errore"
- **File**: `frontend/src/pages/Player.tsx`. Branch creato da `feat/fe-player`: stesso file.
- **Decisioni** (e perché):
  - "Errore qui!" mette in pausa e salva `currentTime` in secondi, con 2 decimali. Si può cambiare fino alla consegna.
  - Dopo refresh o cambio domanda il video riparte dal secondo salvato.
  - Pulsante disattivo finché il video non è pronto o se manca: niente risposte a 0 s per errore.
- **Verifica**: build e lint ok; 39 controlli in Chrome headless ok, con un video `.webm` pubblico per `video_mc` e `video_spot`. Non provato: backend reale, quindi nemmeno la correzione con `tolerance`.
- **Impatti su altri agenti** (API, schema DB, env): nessuno; `Answer.v` in secondi, come da `shared/types.ts`.
- **Mock**: in `candidate-test.json` i due `media` puntano a un video pubblico di prova, su richiesta di Lorenzo.
- **Aperto**: servono i video reali dei pacchetti.

## 2026-12-17 18:09 – Player allineato a `feat/api-attempts`
- **File**: `frontend/src/pages/Player.tsx`. Branch aggiornato a `main` (09e050c).
- **Decisioni** (e perché):
  - Vince il server: risposte, inizio, deadline e consegna arrivano da `GET /attempts/:token`. `localStorage` resta per risposte non ancora inviate, posizione, differenza di orologio e per i mock.
  - 409 al salvataggio = test chiuso: si passa alla consegna, che è idempotente.
  - Dopo `/start` si rifà il GET, per avere signed URL dei video non scaduti.
  - Scheda energia e pulsante "nuvola" NON rifatti: ci sono già in `feat/fe-dashboard` di Devis.
- **Verifica**: build ok, lint senza avvisi su questo file, 45 controlli in Chrome headless ok con un server finto che imita il contratto. Non provato: backend reale (manca il `.env`).
- **Impatti su altri agenti**: nessuno.
- **Aperto**: se il test è già avviato in un altro browser e si preme "Inizia" da un'intro rimasta aperta, il countdown mostrato è troppo lungo (il server chiude comunque in tempo). Si risolve con l'ora del server nella risposta di `/start`.
- **Grafica**: solo struttura e logica; la parte visiva la cura un'altra persona.

## 2026-12-17 18:20 – Prova del player col backend reale
- **Esito**: ok con API e Supabase condivisi: `video_mc`, `video_spot`, `tf`, risposte riprese dal server dopo aver svuotato il browser, cambio scheda contato, punteggio 100 con risposte giuste, consegna automatica alla scadenza, `energy_wh` e `co2_g` salvati.
- **Dati di test**: azienda, test, posizioni, inviti e utente temporanei, tutti cancellati a fine prova.
- **Nota**: `feat/fe-player` e `feat/video-spot` arrivano in un'unica merge request, da `feat/video-spot`: toccano lo stesso file.

## 2026-12-17 18:28 – Certificati nel player (D24)
- **File**: `frontend/src/pages/Player.tsx`. Branch `feat/fe-certificates` = `feat/video-spot` + `feat/certificates`.
- **Decisioni** (e perché):
  - Nome e cognome obbligatorio nell'intro (2-80 caratteri, senza spazi ai lati), passato a `startAttempt(token, name)`.
  - Pagina finale: "Vedi il tuo certificato" solo se `passed` e `cert_code` presenti, anche dopo refresh. Se non superato, nessun esito e nessun punteggio.
  - `localStorage` resta, ridotto: risposte non ancora inviate, posizione, differenza di orologio e mock.
- **Verifica**: build ok, lint ok su `Player.tsx`, 51 controlli coi mock/client finto; prova col backend reale ok, fino alla pagina `/cert/<codice>`. Dati temporanei cancellati.
- **Impatti su altri agenti**: da unire insieme o subito dopo `feat/certificates`: senza, il player non avvia il test (nome obbligatorio).
- **Aperto**: mockup delle 4 schermate e diagramma dell'architettura (D26).

## 2026-12-17 19:15 – Countdown corretto con test già avviato altrove
- **File**: `frontend/src/pages/Player.tsx`. Branch `fix/player-countdown`, da `main` (dec5c3c, MR !3 già unita).
- **Problema**: dopo "Inizia" la differenza di orologio veniva ricalcolata da `started_at`; con un test già avviato in un altro browser il countdown ripartiva da capo (60 s invece di 30 nella prova).
- **Decisione**: si usa quella misurata da `CandidateTest.now` nel GET; `started_at` serve solo coi mock.
- **Verifica**: difetto riprodotto prima della correzione; poi 52 controlli ok con mock/client finto, e prova col backend reale ok. Dati temporanei cancellati.
- **Impatti su altri agenti**: nessuno; non serve più l'ora del server nella risposta di `/start`.

## 2026-12-17 22:01 – Versione desktop e mobile del frontend
- **File**: pagine `app/*`, `Player`, `Dashboard`, `Admin`, `certificate.css`, `components/app/*`, `PositionCard`, `index.css`. Branch `feat/responsive-desktop`, da `main` (5cc97d2).
- **Decisioni** (e perché):
  - Un solo salto principale a 768 px (`md:`): sotto resta il design mobile di Figma, sopra c'è la versione PC.
  - Su PC: menu in alto, schede in griglia (`CardRow`), messaggi a due colonne, profilo a due colonne, "Candidati" al centro, player con video e risposte affiancati (da 1024 px).
  - Certificato leggibile su telefono; la stampa A4 ha le sue regole, non toccate.
  - Dashboard e admin: più larghe su PC; su telefono campi a tutta larghezza e tabelle che scorrono.
- **Verifica**: 16 schermate a 390, 800 e 1440 px senza scorrimento orizzontale della pagina; build e lint ok; 52 controlli del player ok con dati finti. Non riprovato col backend reale.
- **Impatti su altri agenti**: nessun cambio a tipi, API o database.

## 2026-12-17 22:47 – Tema chiaro e scuro
- **File**: nuovi `lib/theme.ts`, `components/ThemeToggle.tsx`, `components/theme-toggle.css`; colori in `index.css` e nelle pagine. Branch `feat/responsive-desktop`.
- **Decisioni** (e perché):
  - Tema in `<html data-theme>`, scelta salvata nel browser; alla prima visita parte scuro, come il design Figma. Vale anche per login, dashboard e admin, che prima erano chiari.
  - Per i colori usare `text-fg`, `bg-glass`, `bg-panel`, `text-leaf`, `text-danger` invece di `text-white`, `bg-white/10` ecc.: cambiano da soli col tema.
  - Schede bianche dell'app candidato e foglio del certificato restano bianchi in entrambi i temi.
  - Pulsante adattato da Uiverse.io (FColombati, licenza MIT): credito in cima ai due file, da non togliere.
- **Verifica**: build e lint ok; cambio di tema e ricarica ok a misura di telefono e PC, con dati finti.
- **Impatti su altri agenti**: nessun cambio a tipi, API o database.

## 2026-12-17 23:59 – Giochi nel test del candidato
- **File**: `frontend/src/pages/Player.tsx`, `frontend/src/index.css`. Branch `feat/quiz-gioco`, da `main` (b5715ee).
- **Decisioni** (e perché):
  - Tutto si basa sulle risposte DATE e sul tempo, mai su giuste/sbagliate: il test non deve svelare le soluzioni.
  - Conto alla rovescia 3-2-1 prima del via: parte prima di avviare il tentativo, quindi non consuma tempo.
  - Omino che avanza sulla pista e salta a ogni risposta; pallini delle domande cliccabili.
  - Timer a semaforo (giallo a metà, rosso nell'ultimo minuto, lampeggia negli ultimi 10 s) e vibrazione a 60 s e 10 s sui telefoni.
  - Test superato: coriandoli e "Boost ottenuto!"; non superato: messaggio neutro come prima.
  - Provata e scartata una versione "escape room" (lucchetti, chiave, porta).
- **Verifica**: build ok; controlli del player ok con dati finti. Non riprovato col backend reale; vibrazione da provare su un telefono vero.
- **Impatti su altri agenti**: nessun cambio a tipi, API o database.