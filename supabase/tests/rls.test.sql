begin;
select plan(13);

-- Two users and a room where only A is seated.
insert into auth.users (id, email, is_anonymous) values
  ('11111111-1111-1111-1111-111111111111', null, true),
  ('22222222-2222-2222-2222-222222222222', null, true);
insert into public.rooms (id, code, status, settings, state, expires_at)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABC234', 'waiting', '{}', '{}', now() + interval '10 minutes');
insert into public.room_seats (room_id, role, user_id, last_seen_at)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'host', '11111111-1111-1111-1111-111111111111', now() - interval '1 hour');
insert into public.join_attempts (user_id) values ('11111111-1111-1111-1111-111111111111');
insert into public.battle_answers (room_id, battle_no, question_index, role, picked, client_elapsed_ms, elapsed_used_ms, points, received_at)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 0, 'host', 'FR', 1000, 1000, 195, now());

select ok((select relrowsecurity from pg_class where oid = 'public.rooms'::regclass), 'RLS on rooms');
select ok((select relrowsecurity from pg_class where oid = 'public.room_seats'::regclass), 'RLS on room_seats');

-- anon sees nothing
set local role anon;
select throws_ok('select * from public.rooms', '42501', null, 'anon cannot read rooms');

-- signed-in member A
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","is_anonymous":true}';
select throws_ok('select * from public.rooms', '42501', null, 'members cannot read rooms directly');
select throws_ok('select * from public.room_seats', '42501', null, 'cannot read room_seats');
select throws_ok('select * from public.battle_answers', '42501', null, 'cannot read battle_answers');
select throws_ok('select * from public.join_attempts', '42501', null, 'cannot read join_attempts');
select ok(public.is_room_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'A is a member');
select lives_ok($$select public.touch_seat('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, 'A can touch their seat');

-- non-member B
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","is_anonymous":true}';
select ok(not public.is_room_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'B is not a member');
select lives_ok($$select public.touch_seat('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')$$, 'touch_seat is a no-op for B');

reset role;
select ok(
  (select last_seen_at > now() - interval '1 minute' from public.room_seats where user_id = '11111111-1111-1111-1111-111111111111'),
  'touch_seat updated only A''s seat'
);

-- Realtime: the topic helper rejects anything but battle:<uuid>
select is(public.battle_topic_room('battle:not-a-uuid'), null, 'bad topics map to no room');

select * from finish();
rollback;
