-- Membership checks, heartbeat RPC and Realtime Authorization for `battle:<room_id>` topics.

create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.room_seats s
    where s.room_id = p_room_id and s.user_id = (select auth.uid())
  );
$$;

-- `battle:<uuid>` → uuid, or null for any other topic (never throws).
create or replace function public.battle_topic_room(p_topic text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when p_topic ~ '^battle:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then substring(p_topic from 8)::uuid
    else null
  end;
$$;

-- Heartbeat (R7): only ever touches the caller's own seat.
create or replace function public.touch_seat(p_room_id uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.room_seats
     set last_seen_at = now()
   where room_id = p_room_id and user_id = (select auth.uid());
$$;

revoke all on function public.is_room_member(uuid) from public, anon;
revoke all on function public.touch_seat(uuid) from public, anon;
grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.touch_seat(uuid) to authenticated;
grant execute on function public.battle_topic_room(text) to authenticated;

-- Only seat holders can receive a room's broadcasts. Clients can't send broadcasts
-- (no INSERT policy for them); they may only track presence on their own room.
create policy "battle members receive room messages"
  on realtime.messages
  for select
  to authenticated
  using (
    public.battle_topic_room((select realtime.topic())) is not null
    and public.is_room_member(public.battle_topic_room((select realtime.topic())))
  );

create policy "battle members track presence"
  on realtime.messages
  for insert
  to authenticated
  with check (
    realtime.messages.extension = 'presence'
    and public.battle_topic_room((select realtime.topic())) is not null
    and public.is_room_member(public.battle_topic_room((select realtime.topic())))
  );
