# Boost · Review tecnica e prova per la commissione

18 dicembre 2026 · Copia di lavoro locale di CLAUDERS, base Git 5674312 con modifiche successive.

## Valutazione

Il prototipo è adatto a una dimostrazione controllata. L'applicazione gestisce più aziende e può crescere aggiungendo moduli al backend Express. La capacità sotto carico simultaneo resta da misurare. Nel presentarlo distinguere il prodotto funzionante, i dati di esempio e il modello economico.

## Prima della presentazione

Con frontend e backend attivi eseguire `npm --prefix backend run demo:check`. Per un URL diverso aggiungere `-- https://nome-del-sito`. Il controllo verifica servizi, dati pubblici, idoneità configurata e loghi. Non richiede password e non consuma gli inviti.


| Priorità | Rischio osservato | Prova o intervento |
|---|---|---|
| Alta | DEMO_PASSWORD è configurata in locale. Le credenziali su Supabase vanno sincronizzate con demo:password. | Verificare prima gli accessi già esistenti in tre profili browser diversi. Evitare il reset del Supabase condiviso durante l'evento. |
| Alta | Il profilo Docker demo lancia solo seed e seed:demo. Le aziende aggiuntive, Barista, gli esempi candidati e il test di codice hanno script separati. | Provare la demo sullo stesso ambiente usato in sala. Conservare una copia dati dedicata alle prove. Per popolare un ambiente demo dedicato dopo il seed base usare npm run seed:extras da backend. Scrive su Supabase. |
| Alta | Gli inviti a tempo si consumano. Più persone con lo stesso link condividono il tentativo. | Preparare un link diverso per ogni prova. Tenere un invito di riserva. Barista è rigiocabile. Verificare che le clip si carichino dalla rete della sala. |
| Alta | L'API usa limiti per IP in memoria. Più client dietro lo stesso proxy possono condividere il limite di 10 avvii al minuto. | Provare da due dispositivi dietro il proxy reale. Verificare gli IP visti dal server e configurare solo i proxy effettivamente fidati. |
| Alta | Un invito anonimo consente l’accesso al risultato sul dispositivo condiviso. | Usare profili browser separati per candidati diversi. Il login avviato dalla schermata di esito riapre il test selezionato. Il candidato deve confermare il collegamento. Chiudere la sessione prima di passare il dispositivo. |
| Media | La chat è in lettura. Le sei anteprime Boost non rilasciano certificati. La mappa è dimostrativa. | Presentare un Boost ottenibile, ad esempio Bartending Base. Le richieste demo usano la società proprietaria del test. Tre insegne della ristorazione appartengono a Demo Voro House. |
| Media | Le offerte demo si generano da configurazione e vengono salvate alla prima richiesta valida. | Verificare lo stato dopo il ricaricamento e nel pannello dell'azienda proprietaria. Una schermata simulata non dimostra l'avvenuta scrittura nel DB. |
| Media | Vari file modificati e nuovi sono ancora fuori dal commit di base. | Verificare che il pacchetto da presentare includa gli asset in frontend/public/marchi, i nuovi moduli e i test. |

## Percorso di prova

1. Aprire /#piani. Confrontare 2027 e 2028 e spiegare la differenza tra un modello Pro e una selezione progettata su richiesta.
2. In /app aprire Barista. Mostrare una scena, il timer e la consegna. Per un risultato ripetibile usare anche un profilo già dotato di Bartending Base.
3. In /app/colloqui verificare le tre offerte idonee e una non idonea. Inviare solo nel contesto di prova concordato. Verificare che non compaia una seconda candidatura dopo il refresh.
4. Per mostrare il lato aziendale usare una posizione assegnata all'azienda con cui si accede. Demo Fit non riceve le richieste di Voro House. Mostrare graduatoria, richieste e certificato pubblico /cert/CLD-2026-A7F3C1.
5. Presentare il pannello energia come simulazione. La CO₂ è una stima semplificata in funzione di tempo, potenza media e modalità alla consegna. Lo storico può includere valori ricostruiti. Non è stato implementato uno spostamento reale del traffico tra server.
6. In caso di connessione instabile tenere pronti filmato o screenshot registrati con dati demo. Il database e i media dipendono da Supabase.

## Scalabilità

| Area | Cosa funziona ora | Limite e prossimo intervento |
|---|---|---|
| Aziende | L'iscrizione ordinaria crea record associati all'account. Il codice ATECO guida la revisione. | Una società coincide con un utente. Separare organizations e memberships, introdurre ruoli HR e verificare isolamento e autorizzazioni per ogni operazione. |
| Offerte | Le aziende creano posizioni e indicano i Boost accettati. | GET /jobs legge le posizioni attive in pagine da 100 e restituisce l’elenco completo. Il limite di 50 è rimosso. Portare ricerca e compatibilità in SQL, paginare per created_at e id, separare il catalogo dei test dalle offerte e dalle richieste personali. |
| Concorrenza | Salvataggio delle risposte tramite RPC e chiusura del tentativo con aggiornamento condizionale. La lettura del tentativo ora usa una query relazionale. | Per accessi simultanei introdurre vincoli e transazioni per copia dei modelli, tentativi e candidature. La verifica prima di un inserimento non elimina le gare. Verificare i duplicati già presenti prima di aggiungere vincoli. |
| Più istanze | Frontend compilato e API Node distribuibili con Docker. | Spostare i limiti in uno store condiviso e isolare il processo che raccoglie i dati energetici. SQLite locale e stato della nuvola in memoria divergerebbero tra istanze. |
| Funzioni | Router separati, tipi TypeScript, validazione e punteggio lato server. | Un nuovo tipo di domanda interessa tipi, editor, player, validazione, risposte e correzione. Usare un registro di tipi con contratti testati e versionare i test pubblicati. Separare le regole demo basate su titolo e foto dalle regole di produzione. |
| Costi e media | Storage con URL firmati, riuso della stessa firma nella singola richiesta, caricamento delle pagine su richiesta. | Misurare banda video, latenza e costi per tentativo. Servire file statici tramite CDN e tenere privati i media dei test. |
| Manutenzione | Il listino è centralizzato in frontend/src/lib/pricing.ts. Le autorizzazioni sono nel backend. | Introdurre tariffe versionate e abbonamenti con periodo, rinnovo e storico lato server prima di fatturare. Consolidare le funzioni ripetute di gestione errori DB e i controlli form. I controlli lint del frontend e del backend sono puliti. |

### Prova di carico da eseguire su staging

Usare un database isolato con oltre 50 offerte e tre gruppi di utenti, ciascuno con link distinti. Provare 10, 50 e 100 sessioni concorrenti. Misurare p95 di apertura, salvataggio e consegna, richieste 429 e 5xx, risposte perse e certificati duplicati. Ripetere con una disconnessione breve e due istanze API. Questi sono scenari di verifica, non capacità dimostrate.

## Listino e conti

Fonte Boost-BusinessPlan.pdf, pagine 5 e 7. Prezzi per azienda, IVA esclusa. La pubblicità segue la revisione chiesta dopo la stesura del PDF.

| Voce | 2027 | Dal 2028 |
|---|---:|---:|
| Standard mensile / annuale | 49 € / 490 € | 79 € / 790 € |
| Pro mensile / annuale | 59 € / 590 € | 99 € / 990 € |
| Selezione su misura una tantum | 299 € | 399 € |
| Aggiornamento per intervento | 199 € | 249 € |
| Pubblicità a consumo | da 10 €/giorno | da 10 €/giorno |

Il documento non divide le funzioni tra Standard e Pro. Nella demo ho incluso video e modelli pronti in Pro, mantenendo separato il lavoro su misura. I vecchi piani platform e platform_pack vengono entrambi esposti come Pro. La demo salva il livello, mostra i due periodi e simula l'upgrade. Fatturazione, sconto di lancio, acquisto di servizi e misurazione del consumo pubblicitario restano da realizzare.

**Controllo dei ricavi.** Il totale 2027 del PDF include la riga pubblicitaria. Nei due anni successivi le somme delle righe superano il totale esattamente dell'importo degli annunci. Verificare le formule prima della discussione.

| Anno | Totale indicato | Somma delle righe originali | Scenario con minimo 10 €/giorno |
|---|---:|---:|---:|
| 2027 | 34.128 € | 34.128 € | 34.328 € |
| 2028 | 140.660 € | 142.820 € | 142.460 € |
| 2029 | 295.696 € | 298.576 € | 298.096 € |

Scenario illustrativo. Le quantità 50, 180 e 240 sono trattate come giornate fatturabili, a parità di altre voci. Se rappresentano clienti occorre conoscere anche la durata media per cliente e il consumo. Il PDF originale resta invariato.

## Evidenze della verifica locale

- Build TypeScript e Vite completata. JavaScript iniziale da circa 598 a 281 kB prima della compressione. Le altre pagine scaricano i moduli quando servono.
- 16 test Node superati e controllo sintattico del backend completato. Verifiche manuali di API e browser a 390 px, pagina prezzi, certificato, pagine candidato, login e inviti demo.
- I due inviti hanno restituito rispettivamente 3 e 5 domande. I filmati segnaposto sono esclusi dai vecchi esempi e dai nuovi seed. Le consegne storiche conservano i punteggi originali.
- Richiesta di colloquio, registrazione aziendale e upgrade provati con risposte simulate. Nessuna candidatura inviata, nessun pagamento, nessun reset del database. Un test isolato esercita le rotte HTTP reali con trasporto Supabase in memoria. La suite e2e che crea e cancella account nel progetto condiviso e i test di carico non sono stati eseguiti.
