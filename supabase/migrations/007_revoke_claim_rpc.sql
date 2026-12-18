-- CLAUDERS | Il recupero certificati passa dall'API (POST /candidates/claim, service_role).
-- Niente più scritture SECURITY DEFINER dal browser.
begin;
revoke execute on function public.claim_candidate_certificates() from authenticated;
drop function if exists public.claim_candidate_certificates();
notify pgrst, 'reload schema';
commit;
