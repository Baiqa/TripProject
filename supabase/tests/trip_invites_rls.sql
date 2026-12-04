begin;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'organizer@test.local', '{"display_name": "Organizer"}'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local', '{"display_name": "Member"}'),
  ('44444444-4444-4444-4444-444444444444', 'outsider@test.local', '{"display_name": "Outsider"}');

insert into public.trips (id, title, start_date, end_date, base_currency, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Турция', '2026-06-01', '2026-06-10', 'KZT',
   '11111111-1111-1111-1111-111111111111');

insert into public.trip_members (trip_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'organizer'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

-- ===== MEM-01: рядовой участник не может создать приглашение =====
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select throws_like(
  $$ insert into public.trip_invites (trip_id, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222') $$,
  '%row-level security%',
  'рядовой участник не может создать приглашение (MEM-01)'
);

reset role;

-- ===== организатор создаёт приглашение =====
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

insert into public.trip_invites (id, trip_id, created_by)
  values ('ffffffff-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
          '11111111-1111-1111-1111-111111111111');

select isnt(
  (select token from public.trip_invites where id = 'ffffffff-1111-1111-1111-111111111111'),
  null,
  'организатор создаёт приглашение, токен генерируется (MEM-01)'
);

-- Токен в реальности узнаётся из URL-ссылки, а не SELECT-ом из trip_invites
-- (она видна только организатору) — поэтому забираем его сейчас, пока ещё
-- организатор, через psql \gset, и дальше подставляем как литерал.
select token as invite_token from public.trip_invites
  where id = 'ffffffff-1111-1111-1111-111111111111' \gset

reset role;

-- ===== MEM-02: превью по токену работает для постороннего без членства =====
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select results_eq(
  format($$ select trip_title, organizer_name, member_count from public.get_invite_preview(%L) $$, :'invite_token'),
  $$ values ('Турция'::text, 'Organizer'::text, 2) $$,
  'превью приглашения видно без членства в поездке (MEM-02)'
);

select throws_like(
  $$ select * from public.get_invite_preview('not-a-real-token') $$,
  '%invite not found or expired%',
  'превью по несуществующему токену бросает исключение'
);

-- ===== MEM-02/03: присоединение по ссылке, повторный переход не дублирует =====
select public.join_trip_via_invite(:'invite_token');

select is(
  (select role from public.trip_members
   where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     and user_id = '44444444-4444-4444-4444-444444444444'),
  'member',
  'присоединение по ссылке добавляет активным участником (MEM-02)'
);

select public.join_trip_via_invite(:'invite_token');

select is(
  (select count(*)::int from public.trip_members
   where trip_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     and user_id = '44444444-4444-4444-4444-444444444444'),
  1,
  'повторный переход по ссылке не создаёт дубликат (MEM-03)'
);

reset role;

-- ===== просроченное/отозванное приглашение не работает =====
insert into public.trip_invites (id, trip_id, created_by, expires_at) values
  ('ffffffff-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '11111111-1111-1111-1111-111111111111', now() - interval '1 day');

select token as expired_token from public.trip_invites
  where id = 'ffffffff-2222-2222-2222-222222222222' \gset

insert into public.trip_invites (id, trip_id, created_by, revoked_at) values
  ('ffffffff-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '11111111-1111-1111-1111-111111111111', now());

select token as revoked_token from public.trip_invites
  where id = 'ffffffff-3333-3333-3333-333333333333' \gset

set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

select throws_like(
  format($$ select public.join_trip_via_invite(%L) $$, :'expired_token'),
  '%invite not found or expired%',
  'просроченное приглашение не позволяет присоединиться'
);

select throws_like(
  format($$ select public.join_trip_via_invite(%L) $$, :'revoked_token'),
  '%invite not found or expired%',
  'отозванное приглашение не позволяет присоединиться'
);

reset role;

select * from finish();
rollback;
