# CLAUDERS – Pitch (5 + 5 + 5 minuti)

Numeri coerenti con `docs/business-plan.md`. Tempi indicativi tra parentesi. Chi parla: **proposta da confermare** (vedi "Ruoli sul palco").

## 1. Pitch business (5 min)

**1. Apertura (0:30)**
> "Avete mai assunto qualcuno che al colloquio sembrava perfetto e il primo giorno di lavoro non sapeva fare il suo mestiere? Per un personal trainer vuol dire un cliente infortunato. Per un installatore fotovoltaico, un impianto pericoloso."

**2. Il problema (0:40)**
- CV e colloqui mostrano cosa uno *dice* di saper fare, non cosa *sa fare*.
- I test online esistenti sono fatti per programmatori e impiegati, non per i mestieri pratici.
- Le aziende attente all'ambiente non hanno un fornitore HR coerente con i loro valori.

**3. La soluzione, in una frase (0:40)**
> "CLAUDERS è una piattaforma in cui il candidato guarda il video di un lavoro vero e deve fermarlo nell'istante esatto dell'errore. Il datore riceve una classifica oggettiva in pochi minuti."

- Test a tempo (anche con immagini e **scene da esplorare**, come un'escape room), classifica oggettiva per il datore.
- Chi supera ottiene un **Boost**: un certificato riutilizzabile per chiedere colloqui ad altre aziende senza rifare il test.

**4. Identità green (0:40)**
- **Sole**: i nostri server vanno a fotovoltaico; i lavori pesanti partono solo quando c'è sole.
- **Clienti scelti**: accettiamo solo aziende di settori compatibili con criteri ESG, verificati con il codice ATECO.
- **CO₂ misurata**: per ogni test mostriamo quanta CO₂ è costata. Il cliente la mette nel suo bilancio di sostenibilità.

**5. Perché è innovativo (0:30)**
- "Ferma il video sull'errore": non esiste nei concorrenti.
- Quiz a scene: il candidato esplora un ambiente di lavoro (il bancone di un bar) e risponde toccando gli oggetti.
- Boost: la competenza dimostrata una volta vale per più aziende.
- Server che si adattano all'energia disponibile: sole → batteria → cloud rinnovabile.

**6. Modello di business (0:40)**
- Standard **49 €/mese**, Pro **59 €/mese** nel 2027 (79 / 99 € dal 2028); annuale = 10 mensilità.
- Pacchetto su misura **299 €**, aggiornamento **199 €**; ads in app per le offerte di lavoro, a consumo.
- Al lancio: un mese gratuito di Standard nei primi 6 mesi.

**7. Mercato e lancio (0:30)**
- Si parte da palestre (5.000–8.000 in Italia) e installatori fotovoltaici (95.000 imprese nelle rinnovabili).
- Marche → Centro Italia → nazionale, con le associazioni di categoria.

**8. Numeri (0:30)**
- Ricavi: **34.128 € → 140.660 € → 295.696 €** (2027–2029).
- Perdita di 3.277 € nel primo anno, utile dal secondo. Fondi 103.000 € (95.000 € capitale + 8.000 € bonus green), fabbisogno 75.604 €, riserva 12.479 €.

**9. Attinenza alla traccia (0:15)**
- Prove pratiche e sfide interattive per settori **non informatici**: esattamente la richiesta.

**10. Chiusura (0:15)**
> "Con CLAUDERS assumi chi sa fare il lavoro, con server che vanno a sole. Grazie."

Regola: la policy clienti si presenta come **criterio ATECO/ESG**. Non si nominano aziende reali.

## 2. Parte tecnica (5 min)

**1. Architettura (1:00)**: diagramma di `docs/architettura.md`. React → API Node (Express) → Supabase (Postgres + Auth + Storage). Tutto in Docker Compose.

**2. Scelte tecnologiche (0:45)**
- **React + Vite + TypeScript + Tailwind**: veloce da sviluppare, tipi condivisi con il backend (`shared/types.ts`).
- **API Node** tra frontend e DB: le soluzioni non arrivano mai al browser.
- **Supabase**: Postgres gestito, autenticazione pronta, RLS.

**3. Sicurezza (1:00)**
- **Timer deciso dal server**: `deadline` calcolata allo start; ogni risposta si salva con un update atomico solo se `now() < deadline`.
- **Soluzioni mai al client**: `stripSolutions` toglie risposte corrette, secondi e tolleranze.
- **JWT Supabase** verificato su ogni endpoint; ruolo admin in `app_metadata`.
- **RLS** su ogni tabella: un'azienda non vede i dati di un'altra. Verificato da un test automatico (`npm run e2e`).
- Anti-copiatura: domande in ordine casuale, ogni test (Boost) una sola volta per candidato, conteggio dei cambi di scheda.

**4. Scalabilità (0:30)**: API stateless → più istanze; video su CDN; Postgres gestito; il failover sul cloud dimostra che regge anche senza sole.

**5. Livello energia (0:30)**: modalità SOLAR / ECO / FAILOVER calcolate dallo stato di produzione e batteria.

**6. Demo dal vivo (1:15)**: vedi `DEMO.md`, sezione "Copione della demo".

**Riserva**: video registrato della demo (da registrare con OBS seguendo lo stesso copione) nel caso la rete non funzioni.

## 3. Domande previste (5 min)
| Domanda | Risposta breve | Chi |
|---|---|---|
| Come si evita che il candidato copi? | Tempo deciso dal server, soluzioni mai nel browser, domande mescolate, un tentativo, cambi di scheda conteggiati e mostrati al datore. Per i video l'errore va riconosciuto *guardando*: non si cerca su Google. | tecnico |
| Cosa succede senza sole? | Prima la batteria (modalità ECO: solo i test in corso), poi il failover automatico su cloud 100% rinnovabile. Il servizio non si ferma mai: lo mostriamo in demo con la "nuvola". | tecnico |
| Come scegliete i clienti? | Codice ATECO all'iscrizione: settori ad alto impatto rifiutati in automatico, casi dubbi (es. produzione di energia) valutati da una persona. È un criterio pubblico, non un giudizio sulle singole aziende. | business |
| Chi produce i video? | Esperti del settore (personal trainer certificati, installatori) pagati con royalty sulle vendite del pacchetto. Poi marketplace per contenuti di terzi. | business |
| Quanto costa produrre un pacchetto? | Nel piano investimenti la produzione video dei pacchetti catalogo (PT, FV) vale 2.000 €; un pacchetto su misura si vende a 299 € (399 € dal 2028). | business |
| Come scala con 1.000 aziende? | API stateless replicabile, DB gestito, video su CDN. 1.000 aziende sono qualche migliaio di test al giorno: poco carico. L'impianto FV si potenzia e il cloud green assorbe i picchi. | tecnico |
| GDPR? | Il test si apre anche solo con il link; il profilo candidato (nome ed email) serve solo per conservare i Boost e chiedere colloqui. Risposte legate al singolo test. Dati in UE (regione europea del progetto Supabase), cancellazione su richiesta; l'informativa privacy prima dell'inizio del test è da aggiungere prima del lancio. Il certificato pubblico mostra solo nome, test e punteggio. | business + tecnico |
| Perché un'azienda dovrebbe pagare? | Un'assunzione sbagliata costa mesi di stipendio; un test costa pochi euro e fa risparmiare ore di colloqui. | business |

## 4. Ruoli sul palco (proposta)
| Parte | Chi |
|---|---|
| Pitch business: apertura, problema, soluzione | Alessandro Urbani |
| Identità green, mercato, numeri | Amira Guendouz, Amir Ghouzlani |
| Parte tecnica: architettura, sicurezza | Michele Animobono |
| Demo dal vivo | Devis Cesaretti (PC della demo), Lorenzo Borzi (candidato) |
| Domande | business: Amira e Amir; tecnico: Michele e Devis |

## 5. Prove
- [ ] Prova completa cronometrata n. 1 (15 min)
- [ ] Prova completa cronometrata n. 2 (15 min)
- [ ] Video di riserva della demo registrato
- [ ] PC della demo: `docker compose up`, seed completato (log del servizio `seed`), connessione a Supabase verificata
