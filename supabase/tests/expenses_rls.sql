begin;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'organizer@test.local', '{"display_name": "Organizer"}'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local', '{"display_name": "Member"}'),
  ('33333333-3333-3333-3333-333333333333', 'observer@test.local', '{"display_name": "Observer"}'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.local', '{"display_name": "Outsider"}'),
  ('55555555-5555-5555-5555-555555555555', 'member2@test.local', '{"display_name": "Member Two"}');

insert into public.trips (id, title, start_date, end_date, base_currency, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Турция', '2026-06-01', '2026-06-10', 'KZT',
   '11111111-1111-1111-1111-111111111111');

-- Намеренно без outsider — он проверяет посторонний доступ, а не состоящий в поездке.
insert into public.trip_members (trip_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'organizer'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'observer'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member');

-- ===== наблюдатель не может создать расход =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select throws_ok(
  $$ select public.create_expense(
       'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
       '22222222-2222-2222-2222-222222222222'::uuid,
       'Такси', 'transport', '2026-06-02'::date, 10000,
       'equal', '{"22222222-2222-2222-2222-222222222222": 10000}'::jsonb
     ) $$,
  'not allowed to create expenses in this trip',
  'наблюдатель не может создать расход'
);

reset role;

-- ===== BR-04: несовпадение суммы долей бросает исключение =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select throws_ok(
  $$ select public.create_expense(
       'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
       '22222222-2222-2222-2222-222222222222'::uuid,
       'Ужин', 'food', '2026-06-02'::date, 10000,
       'exact', '{"22222222-2222-2222-2222-222222222222": 9000}'::jsonb
     ) $$,
  'sum of shares (9000) does not match amount (10000)',
  'create_expense отбивает несовпадение суммы долей (BR-04)'
);

-- ===== участник создаёт расход (успех), автор = вызывающий =====
select public.create_expense(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  '11111111-1111-1111-1111-111111111111'::uuid,
  'Перелёт', 'transport', '2026-06-01'::date, 20000,
  'equal',
  '{"11111111-1111-1111-1111-111111111111": 10000, "22222222-2222-2222-2222-222222222222": 10000}'::jsonb
);

select is(
  (select count(*)::int from public.expenses where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and title = 'Перелёт'),
  1,
  'участник создаёт расход через create_expense'
);

select is(
  (select sum(es.share_minor)::bigint from public.expense_splits es
     join public.expenses e on e.id = es.expense_id
   where e.title = 'Перелёт'),
  20000::bigint,
  'сумма долей равна сумме расхода (BR-04)'
);

reset role;

-- ===== посторонний не видит расходы поездки =====
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select is(
  (select count(*)::int from public.expenses where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'посторонний не видит расходы поездки'
);

reset role;

-- ===== EXP-06: случайный участник (не автор, не организатор) не может удалить чужой расход =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

delete from public.expenses where title = 'Перелёт';

reset role;

select is(
  (select count(*)::int from public.expenses where title = 'Перелёт'),
  1,
  'наблюдатель не может удалить чужой расход (RLS молча не даёт строк на delete)'
);

-- ===== второй расход, автор — организатор, удаляет другой участник =====
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select public.create_expense(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  '11111111-1111-1111-1111-111111111111'::uuid,
  'Отель', 'accommodation', '2026-06-01'::date, 30000,
  'equal',
  '{"11111111-1111-1111-1111-111111111111": 15000, "22222222-2222-2222-2222-222222222222": 15000}'::jsonb
);

reset role;

-- организатор удаляет расход, автором которого является он же (EXP-06: автор может удалить свой расход)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

delete from public.expenses where title = 'Отель';

reset role;

select is(
  (select count(*)::int from public.expenses where title = 'Отель'),
  0,
  'автор (организатор) может удалить свой расход'
);

-- ===== EXP-06: второй участник (не автор "Перелёт", не организатор) не может его удалить =====
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

delete from public.expenses where title = 'Перелёт';

select is(
  (select count(*)::int from public.expenses where title = 'Перелёт'),
  1,
  'не-автор и не организатор не может удалить расход (повторная проверка другим участником)'
);

reset role;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

delete from public.expenses where title = 'Перелёт';

select is(
  (select count(*)::int from public.expenses where title = 'Перелёт'),
  0,
  'организатор может удалить расход, автором которого является другой участник'
);

reset role;

select * from finish();
rollback;
