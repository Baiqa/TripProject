begin;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'organizer@test.local', '{"display_name": "Organizer"}'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local', '{"display_name": "Member"}'),
  ('33333333-3333-3333-3333-333333333333', 'observer@test.local', '{"display_name": "Observer"}'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.local', '{"display_name": "Outsider"}'),
  ('55555555-5555-5555-5555-555555555555', 'left@test.local', '{"display_name": "Left"}');

insert into public.trips (id, title, start_date, end_date, base_currency, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Турция', '2026-06-01', '2026-06-10', 'KZT',
   '11111111-1111-1111-1111-111111111111');

insert into public.trip_members (trip_id, user_id, role, status) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'organizer', 'active'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member', 'active'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'observer', 'active'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member', 'active');

-- ===== SEG-01/02: участник создаёт сегмент с составом одной транзакцией =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

create temp table seg on commit drop as
select public.create_segment(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Стамбул', 'Стамбул, Турция', '2026-06-01', '2026-06-04',
  array['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
        '55555555-5555-5555-5555-555555555555']::uuid[]
) as id;

select is(
  (select count(*)::int from public.segment_members where segment_id = (select id from seg)),
  3,
  'SEG-02: create_segment saves segment with its members'
);

select throws_like(
  $$ select public.create_segment('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Пусто', 'Где-то',
       '2026-06-01', '2026-06-02', array[]::uuid[]) $$,
  '%at least one member%',
  'SEG-02: create_segment rejects empty member list'
);

select throws_like(
  $$ select public.create_segment('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Чужой', 'Где-то',
       '2026-06-01', '2026-06-02', array['44444444-4444-4444-4444-444444444444']::uuid[]) $$,
  '%active trip members%',
  'BR-10: create_segment rejects a non-member of the trip'
);

select throws_like(
  $$ select public.create_segment('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Вне дат', 'Где-то',
       '2026-05-01', '2026-06-02', array['22222222-2222-2222-2222-222222222222']::uuid[]) $$,
  '%within trip dates%',
  'SEG-01: create_segment rejects dates outside the trip'
);

-- ===== SEG-04: участник меняет поля и состав =====
select lives_ok(
  format($$ select public.update_segment(%L, 'Стамбул и Бурса', 'Турция', '2026-06-02', '2026-06-05',
       array['22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555']::uuid[]) $$,
       (select id from seg)),
  'SEG-04: member updates segment'
);

select is(
  (select title || ' ' || start_date::text || ' ' || end_date::text from public.segments where id = (select id from seg)),
  'Стамбул и Бурса 2026-06-02 2026-06-05',
  'SEG-04: segment fields are updated'
);

select is(
  (select array_agg(user_id order by user_id) from public.segment_members where segment_id = (select id from seg)),
  array['22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555']::uuid[],
  'SEG-04: removed member is deleted from segment, kept members stay'
);

reset role;

-- Участник 5555 покидает поездку: остаётся в существующем сегменте (BR-10).
update public.trip_members set status = 'left'
where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and user_id = '55555555-5555-5555-5555-555555555555';

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select lives_ok(
  format($$ select public.update_segment(%L, 'Стамбул и Бурса', 'Турция', '2026-06-02', '2026-06-05',
       array['22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555']::uuid[]) $$,
       (select id from seg)),
  'BR-10: member who left may stay in an existing segment'
);

select throws_like(
  format($$ select public.update_segment(%L, 'Стамбул', 'Турция', '2026-06-02', '2026-06-05',
       array['22222222-2222-2222-2222-222222222222', '44444444-4444-4444-4444-444444444444']::uuid[]) $$,
       (select id from seg)),
  '%active trip members%',
  'BR-10: update_segment rejects adding a non-member'
);

select throws_like(
  format($$ select public.update_segment(%L, 'Стамбул', 'Турция', '2026-06-02', '2026-06-05',
       array[]::uuid[]) $$, (select id from seg)),
  '%at least one member%',
  'SEG-04: update_segment rejects empty member list'
);

reset role;

-- ===== наблюдатель не может изменить сегмент =====
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select throws_like(
  format($$ select public.update_segment(%L, 'Взлом', 'Турция', '2026-06-02', '2026-06-05',
       array['33333333-3333-3333-3333-333333333333']::uuid[]) $$, (select id from seg)),
  '%not allowed%',
  'SEG-04: observer cannot update segment'
);

reset role;

-- ===== посторонний не видит сегмент =====
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select throws_like(
  format($$ select public.update_segment(%L, 'Взлом', 'Турция', '2026-06-02', '2026-06-05',
       array['44444444-4444-4444-4444-444444444444']::uuid[]) $$, (select id from seg)),
  '%segment not found%',
  'SEG-04: outsider cannot update segment'
);

reset role;

-- ===== SEG-04: удаление сегмента снимает привязку элементов маршрута =====
insert into public.itinerary_items (id, trip_id, segment_id, type, title, starts_at, created_by) values
  ('eeeeeeee-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (select id from seg),
   'activity', 'Экскурсия', '2026-06-03 10:00', '22222222-2222-2222-2222-222222222222');

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

delete from public.segments where id = (select id from seg);

select is(
  (select segment_id from public.itinerary_items where id = 'eeeeeeee-1111-1111-1111-111111111111'),
  null,
  'SEG-04: deleting a segment keeps its itinerary items and clears the link'
);

reset role;

select * from finish();
rollback;
