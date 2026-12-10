-- MEM-05/06/07, BR-09: смена роли, исключение и выход участника.
begin;
select plan(17);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'organizer@test.local', '{"display_name": "Organizer"}'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local', '{"display_name": "Member"}'),
  ('33333333-3333-3333-3333-333333333333', 'observer@test.local', '{"display_name": "Observer"}'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.local', '{"display_name": "Outsider"}'),
  ('55555555-5555-5555-5555-555555555555', 'debtor@test.local', '{"display_name": "Debtor"}');

insert into public.trips (id, title, start_date, end_date, base_currency, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Турция', '2026-06-01', '2026-06-10', 'KZT',
   '11111111-1111-1111-1111-111111111111');

insert into public.trip_members (trip_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'organizer'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'observer'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member');

-- Организатор платит 10 000 за двоих: у Debtor баланс −5 000.
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select public.create_expense(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  '11111111-1111-1111-1111-111111111111'::uuid,
  'Ужин', 'food', '2026-06-02'::date, 10000, 'equal',
  '{"11111111-1111-1111-1111-111111111111": 5000, "55555555-5555-5555-5555-555555555555": 5000}'::jsonb
);
reset role;

-- ===== прямая запись в trip_members закрыта =====
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select throws_like(
  $$ update public.trip_members set role = 'observer'
     where user_id = '22222222-2222-2222-2222-222222222222' $$,
  '%permission denied%',
  'организатор не может менять trip_members напрямую, только через RPC'
);

select throws_like(
  $$ delete from public.trip_members where user_id = '22222222-2222-2222-2222-222222222222' $$,
  '%permission denied%',
  'организатор не может удалять строки trip_members (MEM-07: история сохраняется)'
);

select throws_like(
  $$ select public.member_balance('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  '%permission denied%',
  'внутренняя member_balance недоступна клиенту'
);

-- ===== MEM-05: смена роли =====
select lives_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'observer') $$,
  'MEM-05: организатор делает участника наблюдателем'
);

select is(
  (select role from public.trip_members where user_id = '22222222-2222-2222-2222-222222222222'),
  'observer',
  'MEM-05: роль изменилась'
);

select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

select throws_like(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'organizer') $$,
  '%invalid role%',
  'MEM-05: назначить организатора через смену роли нельзя (это MEM-08)'
);

select throws_like(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'member') $$,
  '%member not found%',
  'MEM-05: организатор не может понизить сам себя'
);

-- ===== MEM-05/07, BR-09: исключение =====
select throws_like(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  '%balance not zero%',
  'BR-09: нельзя исключить участника с ненулевым балансом'
);

select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333') $$,
  'MEM-05: организатор исключает участника с нулевым балансом'
);

select is(
  (select status from public.trip_members where user_id = '33333333-3333-3333-3333-333333333333'),
  'left',
  'MEM-07: исключённый получает статус left, строка сохраняется'
);

reset role;

-- ===== не организатор не управляет участниками =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select throws_like(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  '%only organizer%',
  'MEM-05: рядовой участник не может исключать'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select throws_like(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'observer') $$,
  '%only organizer%',
  'посторонний не может менять роли'
);

reset role;

-- ===== MEM-06, BR-09: выход =====
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

select throws_like(
  $$ select public.leave_trip('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '%balance not zero%',
  'BR-09: нельзя выйти с ненулевым балансом'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select throws_like(
  $$ select public.leave_trip('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '%organizer cannot leave%',
  'организатор не может покинуть поездку'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select public.leave_trip('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

select is(
  public.is_trip_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  false,
  'MEM-06: участник с нулевым балансом покидает поездку и теряет доступ'
);

reset role;

-- ===== MEM-02/03: вышедший возвращается по приглашению =====
insert into public.trip_invites (id, trip_id, created_by)
  values ('ffffffff-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
          '11111111-1111-1111-1111-111111111111');
select token as invite_token from public.trip_invites
  where id = 'ffffffff-1111-1111-1111-111111111111' \gset

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select lives_ok(
  format($$ select public.join_trip_via_invite(%L) $$, :'invite_token'),
  'MEM-02: вышедший участник может вернуться по ссылке без ошибки дубликата'
);

select is(
  public.is_trip_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  true,
  'MEM-02: вернувшийся снова активный участник'
);

reset role;

select * from finish();
rollback;
