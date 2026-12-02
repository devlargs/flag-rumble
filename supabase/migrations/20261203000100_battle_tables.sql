-- 1v1 battle rooms (data-model.md §2). Only the `battle` Edge Function (service role) reads
-- and writes these tables: RLS is on and there are no client policies.

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-HJKMNP-Z2-9]{6}$'),
  status text not null check (status in ('waiting', 'playing', 'finished', 'closed')),
  settings jsonb not null,
  state jsonb not null,
  version integer not null default 0,
  expires_at timestamptz not null,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A code is unique among rooms that are still open (FR-003).
create unique index rooms_open_code_key on public.rooms (code) where status <> 'closed';
create index rooms_status_expires_idx on public.rooms (status, expires_at);

create table public.room_seats (
  room_id uuid not null references public.rooms (id) on delete cascade,
  role text not null check (role in ('host', 'guest')),
  user_id uuid not null references auth.users (id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  primary key (room_id, role),
  unique (room_id, user_id)
);
create index room_seats_user_idx on public.room_seats (user_id);

create table public.battle_answers (
  room_id uuid not null references public.rooms (id) on delete cascade,
  battle_no integer not null,
  question_index integer not null check (question_index between 0 and 9),
  role text not null check (role in ('host', 'guest')),
  picked text,
  client_elapsed_ms integer not null,
  elapsed_used_ms integer not null,
  points integer not null,
  received_at timestamptz not null,
  primary key (room_id, battle_no, question_index, role)
);

create table public.join_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index join_attempts_user_at_idx on public.join_attempts (user_id, at);

alter table public.rooms enable row level security;
alter table public.room_seats enable row level security;
alter table public.battle_answers enable row level security;
alter table public.join_attempts enable row level security;

revoke all on public.rooms, public.room_seats, public.battle_answers, public.join_attempts from anon, authenticated;
