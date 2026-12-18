# CLAUDERS – Demo

Tutti i pannelli si aprono da un solo PC con Docker. I dati demo stanno nel Supabase condiviso e si ripristinano solo avviando esplicitamente il profilo demo.

## Avvio
1. Docker Desktop acceso; `.env` nella root (lo passa il coordinatore) con:
   - le chiavi del progetto Supabase condiviso (`SUPABASE_*`, `VITE_SUPABASE_*`): tutti vedono lo stesso database
   - `DEMO_PASSWORD=<password degli account demo>` (almeno 6 caratteri; vuota = account demo non creati)
2. Prima volta o per resettare la demo: `docker compose --profile demo up --build` (avvia anche il servizio `seed`). Poi basta `docker compose up` (oppure `scripts/dev.ps1`): il seed NON riparte da solo.
3. Con il profilo `demo`, aspetta nel log la riga `[seed-demo] pronto` del servizio `seed`, che poi termina: è normale.
4. Apri <http://localhost:5173>.

Password di **tutti** gli account demo: il valore di `DEMO_PASSWORD` nel `.env`. Non è nella repo. Per sincronizzare gli account demo esistenti senza azzerare i dati, eseguire `npm --prefix backend run demo:password` dalla root.

## Controllo rapido

Con l'app in esecuzione, dalla root eseguire `npm --prefix backend run demo:check`. Non avvia tentativi. Per la checklist tecnica e la prova davanti alla commissione vedere [REVIEW-HACKATHON.md](REVIEW-HACKATHON.md).

In un ambiente dedicato, dopo il seed base, `npm --prefix backend run seed:extras` popola aziende, quiz interattivo, esempi informatici e candidati. Questa operazione scrive su Supabase.

## Pannelli
| # | Pannello | Dove | Accesso |
|---|---|---|---|
| 1 | **Admin CLAUDERS** (la nostra piattaforma) | <http://localhost:5173/login> (solo admin) → `/admin` | `admin.clauders@example.com` |
| 2 | **Admin di un'azienda fittizia**: Demo Fit Palestre Srl, piano Pro | <http://localhost:5173/app> (Accedi) → `/dashboard` | `datore.greenfit@example.com` |
| 3 | **Utente fittizio**: candidato Marco Rossi (test completo, 10 min) | <http://localhost:5173/t/demo-marco-rossi> | nessun account (link d'invito) |
| 3b | Candidato per la prova rapida (2 min, porta al certificato) | <http://localhost:5173/t/demo-prova> | nessun account |
| 4 | **Login utente** (area candidati) | <http://localhost:5173/> → "Area candidati": incolla `demo-marco-rossi` o il link intero | nessun account |
| 5 | **Login azienda** (accesso e registrazione con screening ATECO) | <http://localhost:5173/app?tipo=azienda> → `/azienda` | account demo, oppure "Registrati" con un'email nuova |

Altri account e pagine:
| Cosa | Accesso |
|---|---|
| Azienda in revisione (Demo Solare, ATECO 35.11) | `datore.solare@example.com` → "Iscrizione in revisione" |
| Seconda azienda in revisione (Demo Vento, 35.11) | `datore.vento@example.com` |
| Azienda rifiutata (Demo Carbone, ATECO 05.10) | `datore.fossile@example.com` → "Iscrizione rifiutata" con motivo |
| Certificato pubblico | <http://localhost:5173/cert/CLD-2026-A7F3C1> |
| Pannello di prova energia | <http://localhost:3001/energy/panel> (la nuvola chiede il JWT di un utente loggato; dal pannello admin funziona da sola) |

Gli screenshot di tutti i pannelli sono in `docs/mockup/`.

## Cosa provare (test umano)
**1. Admin CLAUDERS**
- [ ] Filtro "In revisione": Demo Solare e Demo Vento.
- [ ] Approva Solare → sparisce; filtro "Attive" → c'è. Login come `datore.solare@…` → entra in dashboard.
- [ ] Rifiuta Vento con un motivo → filtro "Rifiutate" → motivo visibile. Login come `datore.vento@…` → "Iscrizione rifiutata".
- [ ] Esci.

**2. Azienda Demo Fit**
- [ ] Intestazione con piano e ATECO.
- [ ] Pannello admin: scheda energia SOLAR; "Passa una nuvola" → ECO subito, dopo circa 60 s FAILOVER; di nuovo il pulsante → SOLAR.
- [ ] Posizione "Personal trainer – sede di Jesi": classifica con Anna (92%, certificato), Luca (75%, certificato), Sara (42%, 5 cambi scheda, CO₂ 0,13 g) e 2 link "Non ancora iniziato" (uno è quello di Marco Rossi).
- [ ] Link "Certificato" → si apre in una nuova scheda.
- [ ] "Genera link" con il numero di link (nessuna email) → link copiabili; aprine uno in una finestra anonima, inserisci un nome, fai il test → "Aggiorna": compare in classifica col nome scritto.
- [ ] Catalogo Pro. PT mostra "Già aggiunto". Aggiungi il modello Fotovoltaico → compare tra i test; crea una posizione con quel test.

**3. Candidato Marco Rossi**
- [ ] Intro → nome e cognome → "Inizia": countdown dal server.
- [ ] Domande video, scelta multipla, vero/falso e "Errore qui!" (ferma il video).
- [ ] Ricarica la pagina a metà: le risposte restano.
- [ ] Cambia scheda: il conteggio sale (lo vede il datore).
- [ ] Consegna → esito; se superato, codice del certificato.
- [ ] Torna su Demo Fit → "Aggiorna" la classifica: Marco con punteggio, tempo e CO₂.

**4. Login utente (candidato)**
- [ ] Home → incolla `demo-prova` → si apre il test. Con un codice inesistente → messaggio d'errore del player.

**5. Login azienda**
- [ ] Credenziali sbagliate → errore.
- [ ] "Registrati" con una nuova email → form d'iscrizione: ATECO `93.13` → "in revisione" (ogni nuova azienda va approvata); entro 10 s compare nel pannello admin, che la approva → «Ricontrolla» porta alla dashboard. Con un altro account ATECO `05.10` → rifiutata subito.
- [ ] Con un'azienda sul piano Standard: nel catalogo «Passa a Pro» (pagamento simulato) → il pulsante sparisce e «Aggiungi» si attiva.
- [ ] «I tuoi test» → «+ Crea un test»: una domanda a scelta multipla, una vero/falso e una «Video: ferma sull'errore» (carica un video WebM/MP4, mettilo in pausa sull'errore, «Usa questo istante come errore») → «Salva il test» → compare con 🎬. Crea una posizione con quel test e spunta il test tra i boost «(tuo)» → genera un link → fai il test come candidato (il video si vede) → risultato in classifica.
- [ ] «Modifica» su un tuo test: si apre con le domande e l'anteprima del video; cambia il titolo → «Salva le modifiche». «Elimina» su un test usato da una posizione → il popup spiega che non si può; su un test libero → sparisce. Un test già svolto da un candidato non si può modificare (messaggio).

## Copione della demo (5 punti, circa 75 secondi)
1. **Iscrizione**: `/app` → Registrati → "Sono un'azienda" → registra un'azienda con ATECO `93.13` (accettata); mostra `datore.fossile@…` rifiutata.
2. **Posizione**: in Demo Fit crea una posizione con il pacchetto PT o Fotovoltaico.
3. **Candidato**: dal secondo PC o da una finestra anonima apri `/t/demo-prova` → test video a tempo con "ferma il video sull'errore" → certificato.
4. **Classifica e CO₂**: su Demo Fit apri la posizione "Istruttore sala pesi – prova rapida" → "Aggiorna".
5. **Energia**: "Passa una nuvola" → SOLAR → ECO → FAILOVER.

## Reset e controlli
- **Riportare la demo allo stato iniziale** (inviti di nuovo da fare, aziende di nuovo in revisione): `docker compose --profile demo up seed` oppure `docker compose exec backend npm run seed:demo`. Le aziende registrate a mano durante le prove restano: cancellarle da Supabase se serve.
- **Test automatico del flusso** (crea e cancella dati temporanei): `docker compose exec backend npm run e2e -- --runs 3`; con `-- --energia` verifica anche il FAILOVER (circa 60 s in più).
- **Da un altro PC o dal telefono**: apri la dashboard da `http://<ip-del-PC>:5173` (non da `localhost`) e genera lì i link: useranno l'IP del PC e funzioneranno su ogni dispositivo della stessa rete. Dettagli nel README.

## Dodici aziende per la schermata Colloqui

Dalla radice del progetto, con le dipendenze backend installate e il file .env configurato per Supabase, eseguire:

    node backend/scripts/seed-companies.js

Lo script usa SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY sul server. Crea account dimostrativi con la password DEMO_PASSWORD e aziende attive. Si può rilanciare per completare un caricamento interrotto. Con il catalogo standard disponibile collega i test Personal Trainer e Installatore fotovoltaico. Se manca un test, si può rilanciare dopo aver caricato il catalogo.

Le aziende senza posizioni possono mostrare anteprime nella pagina Boost. I dati delle anteprime sono in backend/src/config/demoCompanies.js. Le foto usano una griglia di quattro colonne per tre righe in frontend/public/figma/demo-aziende.png. Mantenere invariati gli indici delle foto.
