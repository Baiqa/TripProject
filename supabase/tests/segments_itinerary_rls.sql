begin;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'organizer@test.local', '{"display_name": "Organizer"}'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local', '{"display_name": "Member"}'),
  ('33333333-3333-3333-3333-333333333333', 'observer@test.local', '{"display_name": "Observer"}'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.local', '{"display_name": "Outsider"}');

insert into public.trips (id, title, start_date, end_date, base_currency, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Турция', '2026-06-01', '2026-06-10', 'KZT',
   '11111111-1111-1111-1111-111111111111');

insert into public.trip_members (trip_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'organizer'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'observer');

-- ===== SEG-01: наблюдатель не может создать сегмент =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select throws_like(
  $$ insert into public.segments (trip_id, title, place, start_date, end_date, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Стамбул', 'Стамбул, Турция', '2026-06-01', '2026-06-03',
             '33333333-3333-3333-3333-333333333333') $$,
  '%row-level security%',
  'наблюдатель не может создать сегмент'
);

reset role;

-- ===== SEG-01: сегмент за пределами дат поездки отбивается триггером =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select throws_like(
  $$ insert into public.segments (trip_id, title, place, start_date, end_date, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'За пределами', 'Где-то', '2026-05-01', '2026-06-03',
             '22222222-2222-2222-2222-222222222222') $$,
  '%segment dates must be within trip dates%',
  'сегмент не может выходить за даты поездки (SEG-01)'
);

-- ===== участник (не наблюдатель) создаёт сегмент в пределах дат поездки =====
insert into public.segments (id, trip_id, title, place, start_date, end_date, created_by) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Стамбул',
   'Стамбул, Турция', '2026-06-01', '2026-06-03', '22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.segments where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  1,
  'участник создаёт сегмент в пределах дат поездки (SEG-01)'
);

-- ===== SEG-02: участник добавляет состав сегмента =====
insert into public.segment_members (segment_id, user_id) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.segment_members where segment_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  2,
  'состав участников сегмента сохраняется (SEG-02)'
);

reset role;

-- ===== наблюдатель не может добавить себя в состав сегмента =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select throws_like(
  $$ insert into public.segment_members (segment_id, user_id)
     values ('dddddddd-dddd-dddd-dddd-dddddddddddd', '33333333-3333-3333-3333-333333333333') $$,
  '%row-level security%',
  'наблюдатель не может добавить себя в состав сегмента'
);

reset role;

-- ===== посторонний не видит сегменты =====
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select is(
  (select count(*)::int from public.segments where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'посторонний не видит сегменты поездки'
);

reset role;

-- ===== ITEM-01/02: наблюдатель не может создать элемент маршрута =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select throws_like(
  $$ insert into public.itinerary_items (trip_id, segment_id, type, title, starts_at, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'dddddddd-dddd-dddd-dddd-dddddddddddd',
             'flight', 'Перелёт', '2026-06-01 08:00', '33333333-3333-3333-3333-333333333333') $$,
  '%row-level security%',
  'наблюдатель не может создать элемент маршрута'
);

reset role;

-- ===== участник создаёт элемент маршрута =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

insert into public.itinerary_items (id, trip_id, segment_id, type, title, starts_at, ends_at, place, created_by) values
  ('eeeeeeee-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'dddddddd-dddd-dddd-dddd-dddddddddddd',
   'flight', 'Перелёт Алматы — Стамбул', '2026-06-01 08:00', '2026-06-01 13:10', 'Аэропорт',
   '22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.itinerary_items where id = 'eeeeeeee-1111-1111-1111-111111111111'),
  1,
  'участник создаёт элемент маршрута (ITEM-01/02)'
);

select throws_like(
  $$ insert into public.itinerary_items (trip_id, type, title, starts_at, ends_at, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'other', 'Некорректный',
             '2026-06-01 10:00', '2026-06-01 09:00', '22222222-2222-2222-2222-222222222222') $$,
  '%itinerary_items_ends_after_starts%',
  'элемент маршрута не может заканчиваться раньше начала'
);

reset role;

select * from finish();
rollback;
