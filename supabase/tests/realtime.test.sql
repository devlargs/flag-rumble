begin;
select plan(3);

insert into auth.users (id, is_anonymous) values
  ('11111111-1111-1111-1111-111111111111', true),
  ('22222222-2222-2222-2222-222222222222', true);
insert into public.rooms (id, code, status, settings, state, expires_at)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABC234', 'waiting', '{}', '{}', now() + interval '10 minutes');
insert into public.room_seats (room_id, role, user_id)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'host', '11111111-1111-1111-1111-111111111111');
insert into realtime.messages (topic, extension, payload, event, private)
  values ('battle:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'broadcast', '{}', 'snapshot', true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
set local realtime.topic = 'battle:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is((select count(*)::int from realtime.messages), 1, 'a member can read the room topic');
select throws_ok(
  $$insert into realtime.messages (topic, extension, payload, event, private)
    values ('battle:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'broadcast', '{}', 'snapshot', true)$$,
  '42501', null, 'members cannot send broadcasts');

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is((select count(*)::int from realtime.messages), 0, 'a non-member cannot read the room topic');

select * from finish();
rollback;
