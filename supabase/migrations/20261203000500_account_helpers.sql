-- Helpers used only by the battle function (service role).

-- Rate limiting for account deletion re-checks shares join_attempts (R8).
alter table public.join_attempts add column kind text not null default 'join'
  check (kind in ('join', 'delete'));

-- Password reset sends mail only for an existing, confirmed account (R20).
create or replace function public.is_confirmed_account_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where lower(u.email) = lower(p_email)
      and u.email_confirmed_at is not null
      and coalesce(u.is_anonymous, false) = false
  );
$$;
revoke all on function public.is_confirmed_account_email(text) from public, anon, authenticated;
