-- Accounts (FR-036–FR-040). Every row cascades from auth.users so deleting the account
-- removes all of the player's data. No table stores another player's id or email.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  updated_at timestamptz not null default now()
);

create table public.player_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  played integer not null default 0,
  wins integer not null default 0,
  losses integer not null default 0,
  ties integer not null default 0,
  check (played = wins + losses + ties),
  check (wins >= 0 and losses >= 0 and ties >= 0)
);

create table public.battle_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  opponent_nickname text not null,
  opponent_kind text not null check (opponent_kind in ('guest', 'account')),
  my_score integer not null,
  opponent_score integer not null,
  result text not null check (result in ('win', 'loss', 'tie')),
  reason text not null check (reason in ('completed', 'forfeit')),
  region text not null,
  difficulty text not null,
  ended_at timestamptz not null default now()
);
create index battle_history_user_ended_idx on public.battle_history (user_id, ended_at desc);

alter table public.profiles enable row level security;
alter table public.player_stats enable row level security;
alter table public.battle_history enable row level security;

revoke all on public.profiles, public.player_stats, public.battle_history from anon, authenticated;
grant select on public.profiles, public.player_stats, public.battle_history to authenticated;

-- Read-own only, and never for anonymous (guest) sessions. Writes go through the function.
create policy "own profile" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);
create policy "own stats" on public.player_stats for select to authenticated
  using (user_id = (select auth.uid()) and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);
create policy "own history" on public.battle_history for select to authenticated
  using (user_id = (select auth.uid()) and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);

-- Writes a finished battle for one account in one transaction (T080): history row + totals.
create or replace function public.record_battle_result(
  p_user_id uuid,
  p_opponent_nickname text,
  p_opponent_kind text,
  p_my_score integer,
  p_opponent_score integer,
  p_result text,
  p_reason text,
  p_region text,
  p_difficulty text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.battle_history (user_id, opponent_nickname, opponent_kind, my_score, opponent_score, result, reason, region, difficulty)
  values (p_user_id, p_opponent_nickname, p_opponent_kind, p_my_score, p_opponent_score, p_result, p_reason, p_region, p_difficulty);

  insert into public.player_stats as s (user_id, played, wins, losses, ties)
  values (p_user_id, 1, (p_result = 'win')::int, (p_result = 'loss')::int, (p_result = 'tie')::int)
  on conflict (user_id) do update set
    played = s.played + 1,
    wins = s.wins + excluded.wins,
    losses = s.losses + excluded.losses,
    ties = s.ties + excluded.ties;
end;
$$;
revoke all on function public.record_battle_result(uuid, text, text, integer, integer, text, text, text, text) from public, anon, authenticated;
