-- 003_attempts.sql – scritture atomiche sui tentativi (D8), chiamate dal backend via RPC.

-- Aggiunge/sovrascrive la risposta a una domanda SOLO se il test è iniziato, non consegnato e non scaduto.
-- Ritorna true se ha salvato, false se il tempo è scaduto / test consegnato / token inesistente.
create or replace function save_answer(p_token text, p_question_id text, p_answer jsonb)
returns boolean language sql as $$
  with u as (
    update attempts
       set answers = answers || jsonb_build_object(p_question_id, p_answer)
     where token = p_token
       and started_at is not null
       and submitted_at is null
       and now() < deadline
    returning 1
  )
  select exists (select 1 from u);
$$;

-- Incrementa il contatore dei cambi scheda di un test in corso.
create or replace function add_tab_switch(p_token text)
returns void language sql as $$
  update attempts
     set tab_switches = tab_switches + 1
   where token = p_token
     and started_at is not null
     and submitted_at is null;
$$;

-- Solo il backend (service_role) può chiamarle.
revoke all on function save_answer(text, text, jsonb) from public, anon, authenticated;
revoke all on function add_tab_switch(text) from public, anon, authenticated;
grant execute on function save_answer(text, text, jsonb) to service_role;
grant execute on function add_tab_switch(text) to service_role;
