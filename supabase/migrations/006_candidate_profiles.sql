-- CLAUDERS | Eseguire una volta nel SQL Editor di Supabase dopo 005_boosts.
-- Le password e gli indirizzi di accesso rimangono in Supabase Auth.
begin;

create table if not exists public.candidate_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  created_at timestamptz not null default now()
);
alter table public.candidate_profiles enable row level security;
revoke all on public.candidate_profiles from public, anon, authenticated;
grant select on public.candidate_profiles to authenticated;
grant all on public.candidate_profiles to service_role;
drop policy if exists read_self on public.candidate_profiles;
create policy read_self on public.candidate_profiles for select to authenticated
  using (id = (select auth.uid()));

alter table public.attempts add column if not exists candidate_id uuid
  references public.candidate_profiles(id) on delete set null;
create index if not exists attempts_by_candidate on public.attempts(candidate_id);
create index if not exists attempts_unlinked_email on public.attempts(lower(email))
  where candidate_id is null and cert_code is not null;

create or replace function public.create_candidate_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'account_type' = 'candidate'
     and new.raw_app_meta_data->>'role' is distinct from 'admin' then
    insert into public.candidate_profiles(id, full_name)
    values (new.id, btrim(new.raw_user_meta_data->>'full_name'))
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.create_candidate_profile() from public, anon, authenticated;
drop trigger if exists clauders_candidate_signup on auth.users;
create trigger clauders_candidate_signup after insert on auth.users
  for each row execute function public.create_candidate_profile();

-- Solo gli account demo marcati dal server prima della migrazione.
insert into public.candidate_profiles(id, full_name)
select id, raw_user_meta_data->>'full_name' from auth.users
where raw_app_meta_data->>'clauders_seed' = 'candidates-v1'
  and raw_user_meta_data->>'account_type' = 'candidate'
on conflict (id) do nothing;
update public.attempts a set candidate_id = u.id
from auth.users u join public.candidate_profiles p on p.id = u.id
where u.raw_app_meta_data->>'clauders_seed' = 'candidates-v1'
  and lower(a.email) = lower(u.email) and u.email like 'clauders-candidate-%@example.invalid'
  and a.candidate_id is null;

-- Solo una sessione confermata via link/OTP recente può recuperare certificati storici.
create or replace function public.claim_candidate_certificates()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  owner_email text;
  affected integer;
begin
  if not exists (
    select 1 from jsonb_array_elements(auth.jwt()->'amr') item
    where item->>'method' = 'otp'
      and (item->>'timestamp')::bigint >= extract(epoch from now()) - 900
  ) then return 0; end if;
  select lower(u.email) into owner_email
    from auth.users u join public.candidate_profiles p on p.id = u.id
    where u.id = owner_id and u.email_confirmed_at is not null
      and lower(u.email) = lower(auth.jwt()->>'email');
  if owner_email is null then return 0; end if;
  update public.attempts set candidate_id = owner_id
    where candidate_id is null and lower(email) = owner_email
      and cert_code is not null and submitted_at is not null;
  get diagnostics affected = row_count;
  return affected;
end;
$$;
revoke all on function public.claim_candidate_certificates() from public, anon, authenticated;
grant execute on function public.claim_candidate_certificates() to authenticated;
notify pgrst, 'reload schema';
commit;
