-- 001_init.sql – schema iniziale CLAUDERS (5 tabelle)
-- Piani e regole ATECO sono costanti nel backend (backend/src/config).
-- Tutte le scritture passano dall'API con service_role: le policy qui sotto sono solo di lettura.

create extension if not exists pgcrypto;

create table companies (
  id         uuid primary key references auth.users on delete cascade,  -- 1 account = 1 azienda
  name       text not null,
  vat        text not null unique,
  ateco      text not null,
  status     text not null default 'pending_review'
             check (status in ('pending_review','active','rejected')),
  plan       text not null default 'standard'
             check (plan in ('standard','platform','platform_pack')),
  reject_reason text,
  created_at timestamptz not null default now()
);

create table tests (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid references companies on delete cascade,  -- NULL = catalogo
  title        text not null,
  sector       text,
  price        numeric,                                      -- solo catalogo
  duration_sec int  not null check (duration_sec > 0),
  pass_score   int  not null default 60,
  questions    jsonb not null default '[]',
  created_at   timestamptz not null default now()
);

create table positions (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  test_id    uuid not null references tests,
  title      text not null,
  created_at timestamptz not null default now()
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

-- RLS: attiva ovunque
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
-- energy_readings: nessuna policy → accessibile solo con service_role (backend)
