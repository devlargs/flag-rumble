begin;
select plan(9);

insert into auth.users (id, email, is_anonymous) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.com', false),
  ('22222222-2222-2222-2222-222222222222', 'b@example.com', false);
insert into public.profiles (user_id, nickname) values
  ('11111111-1111-1111-1111-111111111111', 'Ana'), ('22222222-2222-2222-2222-222222222222', 'Ben');
select public.record_battle_result('11111111-1111-1111-1111-111111111111', 'Ben', 'account', 500, 300, 'win', 'completed', 'World', 'easy');
select public.record_battle_result('22222222-2222-2222-2222-222222222222', 'Ana', 'account', 300, 500, 'loss', 'completed', 'World', 'easy');

select is((select played from public.player_stats where user_id = '11111111-1111-1111-1111-111111111111'), 1, 'stats upserted');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","is_anonymous":false}';
select is((select count(*)::int from public.profiles), 1, 'A reads only their profile');
select is((select count(*)::int from public.player_stats), 1, 'A reads only their stats');
select is((select opponent_nickname from public.battle_history), 'Ben', 'A reads only their history');
select throws_ok($$update public.profiles set nickname = 'X'$$, '42501', null, 'no client updates');
select throws_ok($$insert into public.battle_history (user_id, opponent_nickname, opponent_kind, my_score, opponent_score, result, reason, region, difficulty)
  values ('11111111-1111-1111-1111-111111111111', 'x', 'guest', 1, 0, 'win', 'completed', 'World', 'easy')$$, '42501', null, 'no client inserts');

-- anonymous sessions see nothing even with the same uid
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","is_anonymous":true}';
select is((select count(*)::int from public.battle_history), 0, 'guests have no history access');

reset role;
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is((select count(*)::int from public.profiles where user_id = '11111111-1111-1111-1111-111111111111')
        + (select count(*)::int from public.player_stats where user_id = '11111111-1111-1111-1111-111111111111')
        + (select count(*)::int from public.battle_history where user_id = '11111111-1111-1111-1111-111111111111'), 0,
  'deleting the user cascades to all account rows');
select is((select opponent_nickname from public.battle_history where user_id = '22222222-2222-2222-2222-222222222222'), 'Ana',
  'the opponent keeps their history');

select * from finish();
rollback;
