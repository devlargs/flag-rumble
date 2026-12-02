-- Scheduled cleanup (FR-006, FR-031, R14).
-- `battle_sweep` calls the Edge Function every minute. It reads the function URL and the shared
-- secret from Vault (`battle_sweep_url`, `battle_sweep_secret`); until those exist it does nothing.

create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists supabase_vault;

create or replace function public.call_battle_sweep()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'battle_sweep_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'battle_sweep_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('content-type', 'application/json', 'x-sweep-secret', v_secret),
    body := '{}'::jsonb
  );
end;
$$;
revoke all on function public.call_battle_sweep() from public, anon, authenticated;

select cron.schedule('battle_sweep', '* * * * *', $$select public.call_battle_sweep()$$);
select cron.schedule('join_attempts_cleanup', '17 3 * * *',
  $$delete from public.join_attempts where at < now() - interval '1 day'$$);
-- Closed rooms are removed after 24 h; battle_history is a separate table and stays (FR-031).
select cron.schedule('closed_rooms_cleanup', '23 * * * *',
  $$delete from public.rooms where status = 'closed' and coalesce(closed_at, updated_at) < now() - interval '24 hours'$$);
