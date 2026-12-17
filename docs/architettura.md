# CLAUDERS – Architettura software

Diagramma in Mermaid: GitLab lo mostra già disegnato. Per le slide si può esportare da <https://mermaid.live>.

```mermaid
flowchart LR
  subgraph Client["Browser"]
    D["Datore<br/>/login · /dashboard"]
    A["Admin CLAUDERS<br/>/admin"]
    C["Candidato senza account<br/>/t/:token"]
    P["Chiunque<br/>/cert/:code"]
  end

  subgraph FE["Frontend · React + Vite + TS + Tailwind"]
    UI["Pagine + api/client.ts"]
  end

  subgraph BE["API Node · Express (stateless)"]
    AUTH["requireAuth (JWT Supabase)<br/>requireAdmin · requireActiveCompany"]
    R["Rotte: companies · tests · catalog · positions<br/>attempts · admin · certificates · energy"]
    L["Logica: screening ATECO · piani<br/>timer dal server · punteggio · stripSolutions"]
    EN["Livello energia<br/>SOLAR · ECO · FAILOVER"]
  end

  subgraph SB["Supabase"]
    AU["Auth<br/>email + password"]
    PG[("Postgres + RLS<br/>companies · tests · positions<br/>attempts · energy_readings")]
    ST["Storage video<br/>signed URL brevi"]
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
| Candidato senza account (token nel link) | Meno attrito, meno dati personali (GDPR) |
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
