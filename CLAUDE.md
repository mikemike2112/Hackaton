# CLAUDERS – Piattaforma green di selezione del personale

> Analisi completa del progetto. Fonte di verità operativa: `LINEUP.md`. Le credenziali NON stanno qui (mai su git).

# ==================================================
# 1. TRACCIA (dai docenti)

Ideare, progettare e sviluppare una piattaforma digitale per rivoluzionare la selezione del personale tramite escape room virtuali, prove tecniche e sfide interattive, per valutare concretamente le competenze dei candidati.

- Qualsiasi settore; **non privilegiato l'informatico**. Premiate originalità e creatività.
- Risultato: prototipo funzionante + startup (modello di business, piano economico, strategia commerciale).
- **Da consegnare**: MVP (architettura software, porzione di software codificata, mockup GUI), pitch, business plan.
- **Consegna**: GitLab https://git.iisve.it (solo da rete interna).
- **Identità assegnata all'asta**: GREEN. Capitale iniziale 100.000 € meno il prezzo d'asta.

**Valutazione**
- Giuria business 40%: chiarezza, innovazione tecnologica, validità commerciale, UX, attinenza.
- Giuria tecnica 60%: backend, frontend, scalabilità, scelta e uso delle tecnologie.
- Presentazione: 5 min pitch + 5 min parte tecnica + 5 min domande.

**Squadra CLAUDERS** – IIS "Marconi Pieralisi", Jesi – Lab. Informatica 1
Animobono Michele, Guendouz Amira, Borzi Lorenzo, Cesaretti Devis, Ghouzlani Amir, Urbani Alessandro.
Docenti: Prof.ssa Elisabetta Zingaretti, Prof. Matteo Arcangeli, Prof. Nicola Falcionelli.

# ==================================================
# 2. PRODOTTO

Piattaforma web in cui i datori di lavoro creano test interattivi e a tempo per valutare i candidati a una posizione. Il candidato riceve un link, svolge il test, il datore vede la classifica.

**Identità green**, concreta in tre punti:
1. **Infrastruttura**: server alimentati da fotovoltaico + batteria; i lavori pesanti partono solo col sole.
2. **Clienti**: screening ESG all'iscrizione, rifiutate le aziende di settori inquinanti (codice ATECO).
3. **Prodotto**: CO₂ misurata per ogni test e mostrata al cliente; catalogo orientato ai green jobs.

## Piani

| Piano (`plan`) | Cosa include | Tipi domanda |
|---|---|---|
| `standard` | Quiz uguale per tutti i settori: il datore scrive domande e risposte | `mc`, `tf` |
| `platform` | Builder completo; test creato dal datore o comprato da terzi | + `video_mc`, `video_spot` |
| `platform_pack` | Come `platform` + acquisto dei nostri pacchetti pronti | + catalogo |

Tutti i test sono **a tempo** (`duration_sec`).

## Pacchetti del catalogo
- **Personal Trainer**: video di esercizi, scelta multipla a 10 opzioni di cui una "Nessun errore".
- **Installatore fotovoltaico**: video di montaggio, riconoscere errori di sicurezza/cablaggio.
- Futuri: tecnico pompe di calore, operatore riciclo.

## Tipi di domanda
- `mc`: scelta multipla. `tf`: vero/falso.
- `video_mc`: video + scelta multipla.
- `video_spot`: il candidato mette in pausa il video nell'istante dell'errore; corretto se entro `tolerance` secondi (default 1,5) da `correct_sec`. **Elemento di originalità da mostrare in demo.**

# ==================================================
# 3. ARCHITETTURA

```
React (Vite + TS + Tailwind)
   │ HTTPS (mkcert) · JWT Supabase
   ▼
API Node (Express/Fastify): timer, punteggio, piani, inviti, screening ATECO
   │                └── Energy scheduler (cron)
   ▼  service_role (solo backend)
Supabase: Postgres + RLS · Auth · Storage video
   ▲
Energy collector ← inverter FV (Modbus/SunSpec o API produttore) + batteria
                   (in demo: inverter SIMULATO)
```

Scelta API Node invece di React→Supabase diretto: le risposte corrette non devono mai arrivare al client, e il 60% del voto è tecnico (backend da mostrare).

## Frontend – 3 aree
- `/dashboard` (datore): posizioni, builder test, catalogo, risultati, dashboard energia/CO₂.
- `/t/:token` (candidato, **senza account**): intro → player con countdown → fine.
- `/admin`: revisione aziende `pending_review`. Pacchetti catalogo via seed.

## Livello energia
- **Hosting ibrido**: mini-server su FV + batteria; sotto soglia batteria → failover su cloud 100% rinnovabile.
- **Collector**: ogni 30 s scrive produzione (W), batteria (%), consumo (W) in `energy_readings`.
- **Modalità** (calcolate dallo scheduler):
  - `SOLAR` (surplus): esegue lavori pesanti (transcodifica video, report, analytics).
  - `ECO` (a batteria): solo traffico in tempo reale (test in corso); lavori pesanti in attesa.
  - `FAILOVER` (batteria critica): traffico sul cloud green.
- Lavori pesanti = righe con una colonna di stato (niente tabella `jobs`); lo scheduler le cerca con una query.
- **Video leggeri**: AV1/WebM bitrate adattivo, niente autoplay, poster statico.
- **Demo**: curva solare realistica da seed + pulsante "nuvola" che mostra SOLAR → ECO → FAILOVER.
- Per ogni tentativo si salvano `energy_wh` e `co2_g`; badge "servito al X% dal sole".

## Screening clienti
1. Iscrizione: P.IVA + codice ATECO.
2. Confronto con costante `ATECO_RULES` nel backend:
   - **block** (rifiuto automatico con motivo): `05` carbone, `06` petrolio e gas, `09.1` supporto estrazione, `19.20` raffinazione.
   - **review** (`pending_review`, decide un admin): es. `35.11` produzione energia (fossile o rinnovabile).
   - altrimenti `active`.
3. Senza `status = 'active'` l'azienda non può creare posizioni né inviti (controllo nel backend).
4. Pitch: esporre il **criterio** (ATECO/ESG), non nominare aziende reali.

# ==================================================
# 4. DATABASE (5 tabelle)

Semplificazioni: piani e regole ATECO sono costanti nel codice; 1 account = 1 azienda (`companies.id = auth.uid()`); il catalogo sono `tests` con `company_id NULL`; **acquistare un pacchetto = copiare il test nell'azienda**; domande in `jsonb` dentro `tests`; invito e tentativo sono la stessa riga di `attempts`; risposte in `jsonb`.

```sql
create table companies (
  id         uuid primary key references auth.users,   -- 1 account = 1 azienda
  name       text not null,
  vat        text not null unique,
  ateco      text not null,
  status     text not null default 'pending_review'
             check (status in ('pending_review','active','rejected')),
  plan       text not null default 'standard'
             check (plan in ('standard','platform','platform_pack'))
);

create table tests (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid references companies on delete cascade,  -- NULL = catalogo
  title        text not null,
  sector       text,
  price        numeric,                                      -- solo catalogo
  duration_sec int  not null check (duration_sec > 0),
  pass_score   int  not null default 60,
  questions    jsonb not null default '[]'
);

create table positions (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  test_id    uuid not null references tests,
  title      text not null
);

create table attempts (                -- invito + tentativo + risposte
  id           uuid primary key default gen_random_uuid(),
  position_id  uuid not null references positions on delete cascade,
  email        text not null,
  token        text not null unique,
  expires_at   timestamptz not null,
  started_at   timestamptz,
  deadline     timestamptz,
  submitted_at timestamptz,
  answers      jsonb not null default '{}',
  score        int,
  tab_switches int not null default 0,
  energy_wh    real,
  co2_g        real
);

create table energy_readings (
  ts          timestamptz primary key,
  pv_w        real not null,
  battery_pct real not null,
  load_w      real not null,
  mode        text not null check (mode in ('SOLAR','ECO','FAILOVER'))
);

create index on tests (company_id);
create index on positions (company_id);
create index on attempts (position_id);
```

## Forma del jsonb
```json
// tests.questions
[{ "id": "q1", "type": "video_mc", "prompt": "Errore nello squat?",
   "media": "pt/squat01.webm", "points": 10,
   "options": ["Ginocchia in valgo", "...", "Nessun errore"], "correct": 0 },
 { "id": "q2", "type": "video_spot", "media": "fv/cablaggio.webm",
   "correct_sec": 14.2, "tolerance": 1.5, "points": 10 },
 { "id": "q3", "type": "tf", "prompt": "...", "correct": true, "points": 5 }]

// attempts.answers
{ "q1": { "v": 0, "ms": 8200 }, "q2": { "v": 13.8, "ms": 21000 } }
```
L'API **toglie** `correct`, `correct_sec` e `tolerance` prima di mandare le domande al candidato.

## RLS
```sql
alter table companies       enable row level security;
alter table tests           enable row level security;
alter table positions       enable row level security;
alter table attempts        enable row level security;
alter table energy_readings enable row level security;

create policy own on companies for select using (id = auth.uid());
create policy own_or_catalog on tests for select using (company_id = auth.uid() or company_id is null);
create policy own on positions for select using (company_id = auth.uid());
create policy own on attempts for select using (
  position_id in (select id from positions where company_id = auth.uid()));
-- energy_readings: nessuna policy → solo service_role (backend)
```
Tutte le scritture passano dall'API con `service_role`. Il candidato entra col token, che l'API verifica.

## Limiti accettati
- Niente più utenti per azienda (se serve: `members(user_id, company_id)`).
- Statistiche per singola domanda via `jsonb_array_elements`: più lente, irrilevanti per l'MVP.
- `energy_readings`: ~2.900 righe/giorno; oltre i 30 giorni aggregare o cancellare.

# ==================================================
# 5. REGOLE TECNICHE CHIAVE

- **Timer deciso dal server**: a `POST /attempts/:token/start` → `started_at = now()`, `deadline = now() + duration_sec`. Il client mostra solo il countdown. Alla scadenza il test si chiude da solo.
- **Salvataggio risposta** atomico con controllo del timer nella stessa scrittura:
  `update attempts set answers = answers || $1 where token = $2 and now() < deadline and submitted_at is null`
  0 righe aggiornate → tempo scaduto (rifiuto). Ogni risposta salvata subito: il refresh non perde nulla.
- **Punteggio solo lato server**, alla consegna o alla scadenza.
- **Anti-cheat leggero**: ordine casuale di domande e opzioni, un tentativo per token, conteggio `visibilitychange` in `tab_switches`.
- **Video**: Supabase Storage con signed URL a scadenza breve.
- **Scalabilità** (da dire nel pitch): API stateless → scala orizzontale; video su CDN green; Postgres gestito; Docker compose; il failover cloud dimostra che regge anche senza sole.

## Endpoint minimi
| Metodo | Path | Chi | Cosa |
|---|---|---|---|
| POST | `/companies` | datore | iscrizione + screening ATECO |
| GET/POST | `/tests` | datore | lista / crea test (gating per piano) |
| POST | `/catalog/:id/buy` | datore | copia il test del catalogo nell'azienda |
| POST | `/positions` | datore | crea posizione |
| POST | `/positions/:id/invites` | datore | crea `attempts` con token |
| GET | `/positions/:id/results` | datore | classifica |
| GET | `/attempts/:token` | candidato | test senza risposte corrette |
| POST | `/attempts/:token/start` | candidato | avvia timer |
| PATCH | `/attempts/:token/answers` | candidato | salva risposta |
| POST | `/attempts/:token/submit` | candidato | consegna + punteggio |
| GET | `/energy` | datore | stato energia + CO₂ |

# ==================================================
# 6. PRIORITÀ (24h) – un flusso end-to-end prima di tutto

1. Iscrizione azienda con screening ATECO (in demo: una accettata, una rifiutata).
2. Il datore crea una posizione con pacchetto PT o Fotovoltaico (da seed).
3. Link d'invito → il candidato fa il quiz video a tempo.
4. Il datore vede la classifica e la CO₂ per test.
5. Dashboard energia con inverter simulato e demo SOLAR → ECO → FAILOVER.

Dopo: builder manuale, piano `standard`, pagamenti (in MVP simulati: piano scelto da menu a tendina).

# ==================================================
# 7. COORDINAMENTO AGENTI

Hackathon di 24 ore. Sei uno di **3 agenti AI** (Claude / ChatGPT / altro) sulla stessa repo, ognuno con compiti assegnati da uno sviluppatore umano.

1. **Prima di ogni compito** leggi `LINEUP.md` (root della repo): fonte di verità su obiettivo, architettura, decisioni, stato e chi fa cosa. Non contraddirlo; se pensi sia sbagliato, segnalalo invece di agire.
2. **Dopo ogni compito** aggiungi una voce in `TOLINE-<agente>.md` (es. `TOLINE-claude.md`), mai in `LINEUP.md`. Formato:
   - data/ora, compito
   - file toccati
   - decisioni prese e perché
   - impatti su altri agenti (API, schema DB, variabili d'ambiente)
   - cosa resta aperto
3. Il **coordinatore** (indicato in `LINEUP.md`) valuta i `TOLINE-*.md` e integra in `LINEUP.md` ciò che approva.
4. Lavora solo nei file del tuo compito. Per toccare codice di un altro agente, scrivilo nel TOLINE e chiedi prima.

## Flusso di lavoro
**Piano prima del codice** per ogni modifica non banale (più di un file, nuova funzione, cambio schema/API/dipendenze):
1. Presenta in chat: obiettivo, file coinvolti, passi, alternative scartate e motivo, rischi.
2. **Aspetta l'approvazione** dello sviluppatore.
3. Implementa esattamente il piano approvato; se emerge una deviazione, fermati e chiedi.

Modifiche banali (typo, rinomina, config di una riga): fai direttamente e annota nel TOLINE.

**Modelli**: piano e revisione finale → modello più capace; implementazione → modello intermedio; se ce n'è uno solo, quello per tutto.

## Stile
- Semplice, pragmatico, pulito. Codice minimo che funziona; niente astrazioni o feature non richieste.
- Ogni scelta deve servire la demo finale.
- Un flusso principale funzionante end-to-end > tante funzioni a metà.
- Niente segreti nel codice: tutto in `.env` (con `.env.example` committato). Mai credenziali in questo file.

## Linee guida web app
- **Ambiente**: localhost per sviluppo e demo.
- **HTTPS**: certificato self-signed (`mkcert`).
- **Auth**: JWT di Supabase Auth (non generarne di propri); verifica su ogni endpoint protetto; scadenza breve.
- **Database**: Supabase, RLS attiva su ogni tabella, `service_role` solo lato backend, mai nel frontend.
