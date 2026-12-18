# CLAUDERS – Business plan

> Sviluppato da `docs/brief-business-plan.md`. Le cifre di mercato hanno la fonte accanto; prezzi, volumi e costi sono **ipotesi del team**, da validare con i primi clienti. Il prezzo d'asta non è ancora riportato nei documenti: qui si ipotizza **20.000 €** (capitale 80.000 €). Per aggiornarlo basta cambiare la sezione 13: le percentuali restano valide.

## 1. Executive summary
**CLAUDERS** è una piattaforma web, alimentata a energia solare, con cui le aziende verificano le competenze **pratiche** dei candidati con test interattivi e a tempo. Il candidato guarda un video e deve riconoscere l'errore, anche fermando il video nell'istante esatto in cui avviene. La piattaforma è aperta **solo ad aziende non inquinanti** (screening per codice ATECO) e mostra la CO₂ di ogni test.

- **Per chi**: palestre e catene fitness, installatori fotovoltaici, poi agenzie per il lavoro, enti di formazione e PMI.
- **Come guadagna**: abbonamenti mensili (45–139 €), pacchetti di test pronti (299–349 €), pacchetti su misura.
- **Numeri chiave** (ipotesi): circa 47.000 € di ricavi il primo anno, 179.000 € il secondo e 453.000 € il terzo; pareggio nel secondo anno; perdita massima cumulata di circa 42.000 €, coperta dal capitale iniziale.
- **Stato**: prototipo funzionante (iscrizione con screening, catalogo, inviti, test video a tempo, classifica, certificati, dashboard energia).

## 2. Problema
- CV e colloqui non mostrano cosa un candidato sa **fare**. Un'assunzione sbagliata costa mesi di stipendio, formazione e tempo del responsabile.
- Gli strumenti di test esistenti (TestGorilla, HackerRank, Codility) sono pensati per ruoli informatici o d'ufficio.
- Per i mestieri pratici (personal trainer, installatori, tecnici) mancano prove pronte e credibili: oggi si fa una prova in presenza, lenta e poco confrontabile tra candidati.
- Le aziende attente alla sostenibilità non hanno un fornitore HR coerente con i propri obiettivi ESG.

## 3. Soluzione
1. Il datore crea una posizione e sceglie un test: lo scrive lui o compra un pacchetto pronto dal catalogo.
2. Invia un link ai candidati. Il candidato non deve registrarsi.
3. Il candidato svolge il test a tempo: scelta multipla, vero/falso, domande su video e **"ferma il video sull'errore"**.
4. Il datore vede una classifica oggettiva con punteggio, tempo, cambi di scheda (anti-copiatura) e CO₂.
5. Chi supera riceve un **certificato verificabile** online: valore per il candidato, visibilità per noi.

## 4. Identità green (vantaggio competitivo)
1. **Infrastruttura a fotovoltaico**: server alimentati da pannelli e batteria. I lavori pesanti (transcodifica video, report) partono solo col sole; con poca energia si passa a un cloud 100% rinnovabile.
2. **Clienti selezionati**: all'iscrizione controlliamo il codice ATECO. Rifiutiamo i settori inquinanti (estrazione di carbone, petrolio e gas, raffinazione); i casi dubbi, come la produzione di energia, li valuta una persona.
3. **CO₂ misurata**: per ogni test mostriamo energia e CO₂; il cliente può usare il dato nel bilancio di sostenibilità.
4. **Catalogo green jobs**: pacchetti per i mestieri della transizione (installatore fotovoltaico, poi tecnico pompe di calore, operatore del riciclo).

La policy si presenta come **criterio** (ATECO / ESG), senza citare aziende reali.

## 5. Offerta e prezzi
| Piano | Per chi | Cosa include | Prezzo (ipotesi) |
|---|---|---|---|
| **Standard** | Piccole aziende, qualsiasi settore | Quiz a tempo con scelta multipla e vero/falso scritti dal datore | **45 €/mese** (forbice 39–49) |
| **Piattaforma** | Aziende con test propri | Builder completo, domande video e "ferma il video", test propri o di terzi | **139 €/mese** (forbice 129–149) |
| **Piattaforma + pacchetti** | Aziende che vogliono un test pronto | Piattaforma + pacchetti del nostro catalogo | 139 €/mese + **299–349 €** a pacchetto, una tantum |

Opzioni di prezzo:
- **Annuale**: 2 mesi gratis (Standard 450 €/anno, Piattaforma 1.390 €/anno). Migliora la cassa e riduce il churn.
- **Aziende certificate** (B Corp, ISO 14001): 15% di sconto. Coerente con l'identità, costa poco perché sono i clienti più fedeli.
- **A candidato** per chi assume raramente: 9 € a candidato, minimo 5 candidati.
- **Prova gratuita**: 14 giorni o i primi 10 candidati.

Da validare con 10–15 interviste a palestre e installatori delle Marche prima del lancio.

## 6. Fonti di ricavo
1. **Abbonamenti** (ricorrenti): la base del modello.
2. **Pacchetti del catalogo** (una tantum): margine alto dopo la produzione del video.
3. **Pacchetti su misura** per una singola azienda: 3.000–5.000 € a progetto.
4. **Futuro, marketplace**: enti di formazione e federazioni sportive vendono i propri test; noi tratteniamo il 20%.

## 7. Clienti target
- **Primo mercato**: palestre e catene fitness. In Italia le strutture sono tra **5.000 e 8.000** circa (stime ANIF e di settore, 2019–2021), soprattutto piccoli club indipendenti (circa 60%) ([Sky TG24](https://tg24.sky.it/salute-e-benessere/2019/05/29/italia-sportivi-fitness), [Avvenire](https://www.avvenire.it/economia/lavoro/palestre-chiuse-200mila-posti-a-rischio_44262), [Il Sole 24 Ore](https://en.ilsole24ore.com/art/cresce-mercato-italiano-fitness-oltre-5000-club-e-piu-5-milioni-iscritti-AEXqy6ZD)). Assumono spesso istruttori e personal trainer, con alto turnover.
- **Secondo mercato**: installatori fotovoltaici ed energie rinnovabili. In Italia ci sono circa **95.000 imprese** attive nelle rinnovabili e oltre **2 milioni di impianti** FV connessi a fine 2025 ([Italia Solare, report Q4 2025](https://www.italiasolare.eu/wp-content/uploads/2026/02/20260130_report-q4-fotovoltaico_final-1.pdf), [Il Sole 24 Ore](https://en.ilsole24ore.com/art/photovoltaics-comes-of-age-now-counts-quality-installations-AHzfKtbD)). Il settore cerca personale qualificato e attento alla sicurezza.
- **Dopo**: agenzie per il lavoro, enti di formazione, PMI di qualsiasi settore (piano Standard).

## 8. Mercato
- **Globale**: il mercato del *candidate skills assessment* vale circa **2,3 miliardi $** (2022) con crescita stimata del **12,6% annuo** fino al 2032 ([Allied Market Research](https://www.alliedmarketresearch.com/candidate-skills-assessment-market-A14269)). Le stime del solo software di test pre-assunzione variano molto tra gli analisti; la crescita indicata è del 7–13% annuo.
- **Italia**: l'HR Tech italiano vale circa **700 milioni €**, il 10% di quello europeo; la sola talent acquisition supera i 300 milioni $ (2021), con previsione oltre i 500 milioni $ al 2025 ([CorCom, report HR Tech Italia](https://www.corrierecomunicazioni.it/digital-economy/hr-tech-in-italia-il-giro-daffari-crescera-del-123-al-2025)).
- **Mercato raggiungibile (stima del team)**: palestre (≈6.000) + installatori e PMI delle rinnovabili più strutturate (≈10.000) = **≈16.000 aziende**. Con un ricavo medio di 1.200 €/anno sono ≈19 milioni €/anno. Obiettivo al terzo anno: **330 clienti paganti in media**, circa il 2% del raggiungibile.

Le cifre di settore sono vecchie di qualche anno e vanno aggiornate con dati ISTAT per codice ATECO (93.13 palestre, 43.21 installazione di impianti elettrici).

## 9. Strategia commerciale
- **Lancio per aree**: Marche (anno 1) → Centro Italia (anno 2) → nazionale (anno 3).
- **Prova gratuita** e demo personalizzata: 20 minuti, con il pacchetto del settore del cliente.
- **Accordi** con associazioni di categoria (palestre, installatori FV) ed enti di formazione: sconto agli iscritti, test usati anche nei corsi.
- **Contenuti e LinkedIn** sul tema "assunzioni sostenibili"; il certificato condiviso dai candidati porta visibilità gratuita.
- **Fiere** green e del fitness (es. Rimini Wellness, Key Energy).
- **Argomento ESG**: la CO₂ di ogni test è un dato pronto per il bilancio di sostenibilità del cliente.

## 10. Concorrenza
| | CLAUDERS | TestGorilla | HackerRank / Codility | Prova in presenza |
|---|---|---|---|---|
| Mestieri pratici (fitness, impianti) | ✅ pacchetti video dedicati | ⚠️ pochi test generici | ❌ solo programmazione | ✅ ma lenta |
| "Ferma il video sull'errore" | ✅ | ❌ | ❌ | ❌ |
| Confrontabilità tra candidati | ✅ classifica oggettiva | ✅ | ✅ | ❌ |
| Tempo del datore | minuti | minuti | minuti | ore per candidato |
| Infrastruttura solare + CO₂ per test | ✅ | ❌ | ❌ | – |
| Clienti selezionati con criteri ESG | ✅ | ❌ | ❌ | – |
| Prezzo d'ingresso | 45 €/mese | più alto, in $ | più alto, in $ | costo del personale |

La nostra differenza: **prove su video per mestieri pratici + infrastruttura solare + clientela selezionata con criteri ambientali**.

## 11. Costi
| Voce | Tipo | Stima |
|---|---|---|
| Impianto FV piccolo + batteria + mini-server | investimento iniziale | 8.000 € (forbice 5.000–10.000) |
| Cloud di riserva 100% rinnovabile, database gestito, storage video | ricorrente | 200 €/mese il primo anno, cresce con i clienti (50–800) |
| Produzione video di un pacchetto (riprese + esperto del settore) | per pacchetto | 3.000 € (forbice 2.000–4.000) |
| Sviluppo, manutenzione, supporto | personale | vedi piano economico |
| Marketing, fiere, contenuti | ricorrente | vedi piano economico |
| Legale (privacy/GDPR, contratti, termini d'uso) | iniziale + ricorrente | 5.000 € il primo anno, poi 4.000–6.000 €/anno |

## 12. Piano economico a 3 anni
**Ipotesi**: clienti medi paganti nell'anno (non a fine anno); prezzi della sezione 5; pacchetto medio 320 €; pacchetto su misura 4.000 €.

| Ricavi | Anno 1 | Anno 2 | Anno 3 |
|---|---:|---:|---:|
| Clienti Standard (media) | 20 | 80 | 200 |
| Clienti Piattaforma (media) | 12 | 50 | 130 |
| Abbonamenti Standard (45 €/mese) | 10.800 € | 43.200 € | 108.000 € |
| Abbonamenti Piattaforma (139 €/mese) | 20.016 € | 83.400 € | 216.840 € |
| Pacchetti del catalogo venduti | 25 → 8.000 € | 90 → 28.800 € | 220 → 70.400 € |
| Pacchetti su misura | 2 → 8.000 € | 6 → 24.000 € | 12 → 48.000 € |
| Marketplace (commissioni) | – | – | 10.000 € |
| **Totale ricavi** | **46.816 €** | **179.400 €** | **453.240 €** |

| Costi | Anno 1 | Anno 2 | Anno 3 |
|---|---:|---:|---:|
| Impianto FV + server (e potenziamento) | 8.000 € | 1.000 € | 6.000 € |
| Cloud, database, storage | 2.400 € | 4.800 € | 9.600 € |
| Produzione video (pacchetti nuovi) | 4 → 12.000 € | 4 → 12.000 € | 6 → 18.000 € |
| Personale (sviluppo, supporto, vendite) | 45.000 € | 110.000 € | 220.000 € |
| Marketing e fiere | 12.000 € | 30.000 € | 55.000 € |
| Legale e GDPR | 5.000 € | 4.000 € | 6.000 € |
| Altro (commercialista, assicurazioni, software) | 4.000 € | 8.000 € | 15.000 € |
| **Totale costi** | **88.400 €** | **169.800 €** | **329.600 €** |

| Risultato | Anno 1 | Anno 2 | Anno 3 |
|---|---:|---:|---:|
| Utile / perdita dell'anno | **−41.584 €** | **+9.600 €** | **+123.640 €** |
| Cumulato | −41.584 € | −31.984 € | +91.656 € |

- **Pareggio mensile**: nel corso del secondo anno, quando i ricavi superano circa 14.000 €/mese.
- **Pareggio cumulato**: durante il terzo anno.
- **Fabbisogno massimo di cassa**: circa 42.000 €, coperto dal capitale (80.000 € nell'ipotesi d'asta) con un margine di riserva.
- **Margine lordo** sugli abbonamenti: oltre l'85%, perché l'energia è autoprodotta e il cloud costa poco per cliente.

**Sensibilità**: con la metà dei clienti previsti e gli stessi costi, la perdita è di circa 65.000 € il primo anno e 80.000 € il secondo (−145.000 € cumulati, oltre il capitale). In quel caso va ridotto il personale (sviluppo dai soci, vendite a provvigione) o cercato un piccolo round o un bando (es. Smart&Start, bandi regionali per startup innovative).

## 13. Uso del capitale
Ipotesi: 100.000 € − 20.000 € d'asta = **80.000 €**.

| Voce | % | Importo |
|---|---:|---:|
| Sviluppo e personale (primo anno) | 38% | 30.000 € |
| Marketing, fiere, prova gratuita | 19% | 15.000 € |
| Produzione dei primi 4 pacchetti video | 15% | 12.000 € |
| Impianto FV + batteria + mini-server | 10% | 8.000 € |
| Legale e GDPR | 6% | 5.000 € |
| Riserva di cassa | 12% | 10.000 € |
| **Totale** | 100% | **80.000 €** |

## 14. Rischi e mitigazioni
| Rischio | Mitigazione |
|---|---|
| Contenuti dei pacchetti costosi da produrre | Partire con 2 pacchetti; esperti del settore pagati con royalty sulle vendite; marketplace per contenuti di terzi |
| Il sole non basta | Batteria e failover automatico su cloud rinnovabile: il servizio non si ferma (mostrato nella demo) |
| Lo screening riduce il mercato | Scelta di posizionamento: attira le aziende con obiettivi ESG, in crescita |
| Privacy dei candidati | Dati minimi, nessun account per il candidato, dati in UE, informativa GDPR, cancellazione su richiesta |
| Copiatura durante il test | Tempo deciso dal server, soluzioni mai inviate al browser, conteggio dei cambi di scheda, un tentativo per link |
| Pochi clienti nel primo anno | Prova gratuita, accordi con le associazioni, prezzo d'ingresso basso (piano Standard) |
| Concorrenti grandi che copiano l'idea | Vantaggio sui contenuti video di settore e sulla community green; brand ESG difficile da copiare in modo credibile |

## 15. KPI
| KPI | Obiettivo anno 1 |
|---|---|
| Aziende attive (paganti) | 50 a fine anno |
| Conversione prova → abbonamento | ≥ 25% |
| Churn mensile | ≤ 3% |
| Pacchetti venduti | 25 |
| Test svolti al mese | 500 a fine anno |
| Candidati che completano il test | ≥ 80% |
| Energia servita dal fotovoltaico | ≥ 80% |
| CO₂ media per test | < 1 g |

## 16. Team
Squadra CLAUDERS – IIS "Marconi Pieralisi", Jesi. I ruoli sono una **proposta da confermare**:

| Persona | Ruolo proposto |
|---|---|
| Michele Animobono | Backend, coordinamento tecnico (CTO) |
| Devis Cesaretti | Frontend datore e amministrazione, demo |
| Lorenzo Borzi | Frontend candidato, video, energia |
| Amira Guendouz | Business plan e finanza |
| Amir Ghouzlani | Marketing, vendite, partnership |
| Alessandro Urbani | Pitch, comunicazione, contenuti |

## 17. Coerenza con il pitch
I numeri usati nel pitch (`docs/pitch.md`) sono quelli di questo documento: prezzi 45 / 139 € al mese, pacchetti 299–349 €, ricavi 47k → 179k → 453k €, pareggio nel secondo anno, capitale 80k € (da aggiornare con il prezzo d'asta reale).
