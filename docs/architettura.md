# CLAUDERS – Architettura software

Diagramma in Mermaid: GitLab lo mostra già disegnato. Per le slide si può esportare da <https://mermaid.live>.

```mermaid
flowchart LR
  subgraph Client["Browser"]
    D["Datore<br/>/app → /azienda · /dashboard"]
    A["Admin CLAUDERS<br/>/login → /admin"]
    C["Candidato<br/>/app (Boost, colloqui) · /t/:token (test)"]
    P["Chiunque<br/>/cert/:code"]
  end

  subgraph FE["Frontend · React + Vite + TS + Tailwind"]
    UI["Pagine + api/client.ts"]
  end

  subgraph BE["API Node · Express (stateless)"]
    AUTH["requireAuth (JWT Supabase)<br/>requireAdmin · requireActiveCompany"]
    R["Rotte: companies · tests · media · catalog · positions<br/>attempts · boosts/jobs · admin · certificates · energy"]
    L["Logica: screening ATECO · piani · un test per Boost<br/>timer dal server · punteggio · stripSolutions"]
    EN["Livello energia<br/>SOLAR · ECO · FAILOVER"]
  end

  subgraph SB["Supabase"]
    AU["Auth<br/>email + password"]
    PG[("Postgres + RLS<br/>companies · tests · positions · attempts<br/>candidate_profiles · interview_requests · messages")]
    ST["Storage video e immagini<br/>signed URL brevi"]
  end

  subgraph GREEN["Infrastruttura green"]
    FV["Fotovoltaico + batteria<br/>(simulato in demo)"]
    CL["Cloud 100% rinnovabile<br/>(failover)"]
  end

  D & A & C & P --> UI
  UI -- "HTTPS · Bearer JWT" --> AUTH
  UI -- "login" --> AU
  AUTH --> R --> L
  L -- "service_role (solo backend)" --> PG
  L -- "signed URL" --> ST
  AUTH -. "verifica JWT" .-> AU
  EDB[("SQLite energy.db<br/>letture ogni 30 s")]
  EN --> EDB
  FV --> EN
  EN -- "batteria critica" --> CL
  EN -. "lavori pesanti solo con il sole" .-> L
```

## Scelte chiave
| Scelta | Perché |
|---|---|
| API Node tra React e database | Le risposte corrette non arrivano mai al browser; timer e punteggio decisi dal server |
| Supabase (Postgres + Auth + Storage) | Database gestito, login pronto, RLS su ogni tabella |
| `service_role` solo nel backend | Il frontend non scrive mai sul DB; la RLS blocca le letture tra aziende |
| Test con link `/t/:token`, Boost e colloqui con profilo candidato | Il test si apre anche senza account; il profilo serve solo per tenere i Boost e chiedere colloqui |
| Domande in `jsonb` (mc, tf, immagine, video, scena) | Un tipo nuovo, come il quiz a scene, non richiede modifiche al database |
| Il Boost è il certificato di un test superato (`attempts.cert_code`) | Niente tabella in più; un test per Boost per candidato, controllato dal backend |
| Energia in SQLite locale, separata da Supabase | ~2.900 letture al giorno scritte anche senza rete; nel cloud va solo il riassunto per test (Wh, CO₂) |
| API stateless | Più istanze dietro un bilanciatore: scala in orizzontale |
| Docker Compose | Stesso ambiente su ogni PC; un comando per avviare la demo |
| Livello energia | I lavori pesanti partono solo col sole; con la batteria critica il traffico passa a un cloud rinnovabile |

## Flusso di un test
```mermaid
sequenceDiagram
  participant Dat as Datore
  participant API
  participant DB as Postgres
  participant Can as Candidato
  Dat->>API: POST /positions/:id/invites
  API->>DB: attempts (token, scadenza)
  API-->>Dat: link /t/<token>
  Can->>API: GET /attempts/:token
  API-->>Can: domande SENZA soluzioni
  Can->>API: POST /start {nome}
  API->>DB: started_at = now(), deadline = now() + durata
  loop ogni risposta
    Can->>API: PATCH /answers
    API->>DB: update atomico solo se now() < deadline
  end
  Can->>API: POST /submit
  API->>DB: punteggio lato server, CO₂, certificato se superato
  Dat->>API: GET /positions/:id/results
  API-->>Dat: classifica + CO₂
```

## Quiz a scene (escape room)
```mermaid
sequenceDiagram
  participant Can as Candidato
  participant P as Player (React)
  participant API
  Can->>P: apre la stanza (immagine + oggetti, precaricati)
  Can->>P: passa sopra un oggetto (alone) e lo clicca
  P-->>Can: domanda su quell'oggetto (scelta multipla o risposta aperta)
  Can->>API: PATCH /answers (salvata subito, timer dal server)
  P-->>Can: l'oggetto sparisce; finiti gli oggetti → domanda successiva
```
Ogni oggetto è una domanda `scene` con la stessa immagine di scena, un livello trasparente (`layer`) e l'area cliccabile (`hotspot` in %). Le domande a opzioni si correggono da sole; quelle aperte le valuta il datore.

## Schemi del database
- `docs/schema-er.png`: schema ER concettuale (entità, associazioni, cardinalità) dei due database.
- `docs/schema-logico.png`: tabelle, chiavi e tipi.
