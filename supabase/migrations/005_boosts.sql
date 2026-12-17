-- 005_boosts.sql – Boost (certificati riutilizzabili), richieste di colloquio, chat demo.
-- Boost = certificato (tentativo superato, 004). Identità del boost tra aziende = pacchetto del catalogo d'origine.
-- Energia: energy_readings esce da Supabase → DB locale separato (SQLite del backend, vedi backend/src/lib/energyStore.js).

-- 1. Test: da quale pacchetto del catalogo è stato copiato (POST /catalog/:id/buy). NULL = test proprio o catalogo.
alter table tests add column if not exists source_id uuid references tests on delete set null;
update tests t set source_id = c.id
  from tests c
 where c.company_id is null and t.company_id is not null and t.source_id is null and t.title = c.title;
create index if not exists tests_source_id_idx on tests (source_id);

-- 2. Posizioni: boost accettati come idonei (id di test del CATALOGO) + dati della card colloquio.
alter table positions add column if not exists accepted_boosts uuid[] not null default '{}';
alter table positions add column if not exists requirements text;
alter table positions add column if not exists city text;

-- 3. Richieste di colloquio: il candidato con un boost accettato chiede un colloquio all'azienda (senza rifare il test).
create table if not exists interview_requests (
  id             uuid primary key default gen_random_uuid(),
  position_id    uuid not null references positions on delete cascade,
  cert_code      text not null references attempts (cert_code) on delete cascade,
  candidate_name text not null,
  email          text not null,
  message        text,
  status         text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at     timestamptz not null default now(),
  unique (position_id, cert_code)
);
create index if not exists interview_requests_position_idx on interview_requests (position_id);

-- 4. Messaggi: SOLO dati demo (seed), mostrati nella sezione Messaggi del candidato. Niente chat in tempo reale.
create table if not exists messages (
  id           uuid primary key default gen_random_uuid(),
  cert_code    text not null references attempts (cert_code) on delete cascade,
  company_name text not null,
  body         text not null,
  from_company boolean not null default true,
  sent_at      timestamptz not null default now()
);
create index if not exists messages_cert_idx on messages (cert_code);

-- 5. RLS e permessi (come 001/002): scritture solo dal backend con service_role.
alter table interview_requests enable row level security;
alter table messages           enable row level security;
create policy own on interview_requests for select using (
  position_id in (select id from positions where company_id = auth.uid()));
-- messages: nessuna policy → solo service_role
grant all on interview_requests, messages to service_role;
grant select on interview_requests to authenticated;

-- 6. Energia fuori da Supabase.
drop table if exists energy_readings;
