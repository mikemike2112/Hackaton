# CLAUDERS · Profili candidato e pubblicazione

## Al collega che gestisce Supabase

1. Sul progetto condiviso con migrazioni da 001 a 005 già applicate, apri SQL Editor e avvia tutto il file `supabase/migrations/006_candidate_profiles.sql`. È transazionale e rieseguibile.
2. In Authentication abilita il provider email con conferma dell'indirizzo. Imposta almeno 12 caratteri per le nuove password anche lato server. L'app usa Supabase Auth per registrazione e login. Hash bcrypt e salt restano gestiti da Auth. Non copiare le password in public.
3. Configura Site URL e autorizza i redirect HTTPS del dominio scelto verso `/app` e `/app?recupera=1`. Per il recupero serve il link di accesso via email. Verifica l'invio SMTP e l'apertura del link. Per le prove locali aggiungi anche gli stessi percorsi su http://localhost:5173.
4. Verifica con la query seguente. Per i dati di prova già caricati sono previsti 8 profili demo e 8 tentativi collegati.

```sql
select count(distinct p.id) as profili_demo, count(a.id) as tentativi_demo
from public.candidate_profiles p
join auth.users u on u.id = p.id
left join public.attempts a on a.candidate_id = p.id
where u.raw_app_meta_data->>'clauders_seed' = 'candidates-v1';
```

5. Registrati come candidato con una casella di prova accessibile. Conferma la mail, completa un quiz e riaccedi da un altro browser. Controlla Boost e profilo. I precedenti utenti senza account devono registrarsi con la stessa email e scegliere **Recupera certificati precedenti via email** in Profilo. Il recupero richiede una sessione OTP recente e collega solo certificati senza proprietario con email corrispondente. I vecchi inviti anonimi senza email non vengono assegnati automaticamente.

## Dati dimostrativi

Gli otto utenti Auth di prova hanno password casuali indipendenti che lo script non conserva. Per una prova interattiva crea un candidato con un indirizzo accessibile. Non pubblicare service_role o il file .env.

Su un ambiente nuovo, dopo le migrazioni, dalla cartella backend con le dipendenze installate e le variabili configurate, esegui `npm run seed`, `node scripts/seed-companies.js`, poi `node scripts/seed-candidates.js`. Le conversazioni e richieste verso Demo Hotel richiedono anche l'hotel con un annuncio compatibile già presente. Sul progetto condiviso questi dati sono già stati caricati. Evita il seed di reset.

## Container per il server

Usa `Dockerfile.production` dalla radice della repo. In fase di build passa solo VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (chiave pubblica). Ad esempio, con le due variabili già esportate nell'ambiente:

```sh
docker build -f Dockerfile.production --build-arg VITE_SUPABASE_URL --build-arg VITE_SUPABASE_ANON_KEY -t clauders:prod .
```

A runtime configura SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY tramite secret del provider, PUBLIC_APP_URL e CORS_ORIGIN con l'origine HTTPS pubblica. Usa valori singoli senza commenti in linea. Esponi la porta PORT (default 3001) dietro HTTPS, con health check su `/api/health`. Se il server è raggiungibile solo tramite un proxy fidato, imposta TRUST_PROXY_HOPS al numero esatto di proxy. La UI e le API sotto /api condividono il dominio. Per lo storico energetico SQLite monta un volume persistente scrivibile dall'utente node in /app/backend/data. Utilizza una sola replica per questo ambiente demo.
