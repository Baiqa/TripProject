begin;
select plan(7);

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

-- ===== наблюдатель не может отметить перевод =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select throws_ok(
  $$ select public.create_transfer(
       'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
       '11111111-1111-1111-1111-111111111111'::uuid,
       '22222222-2222-2222-2222-222222222222'::uuid,
       5000, '2026-06-05'::date
     ) $$,
  'not allowed to record transfers in this trip',
  'наблюдатель не может отметить перевод'
);

reset role;

-- ===== from_user = to_user бросает исключение =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select throws_ok(
  $$ select public.create_transfer(
       'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
       '22222222-2222-2222-2222-222222222222'::uuid,
       '22222222-2222-2222-2222-222222222222'::uuid,
       5000, '2026-06-05'::date
     ) $$,
  'from_user and to_user must differ',
  'перевод самому себе невозможен'
);

-- ===== участник отмечает перевод (BAL-04), автор = вызывающий =====
select public.create_transfer(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  '11111111-1111-1111-1111-111111111111'::uuid,
  '22222222-2222-2222-2222-222222222222'::uuid,
  5000, '2026-06-05'::date
);

select is(
  (select count(*)::int from public.settlements where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and amount_minor = 5000),
  1,
  'участник отмечает перевод через create_transfer'
);

reset role;

-- ===== посторонний не видит переводы поездки =====
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select is(
  (select count(*)::int from public.settlements where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'посторонний не видит переводы поездки'
);

reset role;

-- ===== BAL-05: не автор и не организатор не может отменить чужой перевод =====
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

delete from public.settlements where amount_minor = 5000;

reset role;

select is(
  (select count(*)::int from public.settlements where amount_minor = 5000),
  1,
  'не автор и не организатор не может отменить чужой перевод'
);

-- ===== BAL-05: автор может отменить свой перевод =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

delete from public.settlements where amount_minor = 5000;

reset role;

select is(
  (select count(*)::int from public.settlements where amount_minor = 5000),
  0,
  'автор может отменить свой перевод'
);

-- ===== BAL-05: организатор может отменить перевод другого участника =====
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

select public.create_transfer(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  '11111111-1111-1111-1111-111111111111'::uuid,
  '55555555-5555-5555-5555-555555555555'::uuid,
  3000, '2026-06-06'::date
);

reset role;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

delete from public.settlements where amount_minor = 3000;

reset role;

select is(
  (select count(*)::int from public.settlements where amount_minor = 3000),
  0,
  'организатор может отменить перевод, автором которого является другой участник'
);

select * from finish();
rollback;
