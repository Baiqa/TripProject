-- Тестовые пользователи и демонстрационная поездка (раздел 14 ТЗ):
-- четверо друзей (Айдос, Дана, Ерлан, Мадина), поездка в Турцию.
-- Пароль для входа у всех: "password123".
--
-- Расходы ниже — упрощённый пересказ src/mocks/demo-trip.ts: только в базовой
-- валюте (KZT), так как мультивалютность (EXP-10) ещё не реализована —
-- в отличие от мока, где часть расходов в USD/TRY. Сегменты (SEG-*) тоже
-- не реализованы, поэтому круг участников расхода задан явно, без сегмента.
--
-- Все вставки — от имени postgres (owner таблиц), минуя RLS, как и фикстуры
-- в supabase/tests/trips_rls.sql.

-- Айдос/Дана/Ерлан/Мадина — d0000001.../d0000004...: диапазон выбран специально
-- отличным от 1111.../5555... и aaaa.../bbbb..., которые supabase/tests/*.sql
-- использует для своих фикстур, иначе auth.users здесь и в тесте конфликтуют
-- по первичному ключу (seed-данные постоянны, фикстуры теста — внутри своей
-- транзакции, но PK общий).
-- Токен-поля явно '' , а не NULL: GoTrue (Go) сканирует их как непустые строки,
-- и NULL здесь валит password-логин с 500 "Database error querying schema" —
-- воспроизводится именно на удалённом проекте, где эти строки вставлены не
-- через Admin API, а напрямую (как и здесь).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token
) values
  ('00000000-0000-0000-0000-000000000000', 'd0000001-0000-0000-0000-000000000001', 'authenticated', 'authenticated',
   'aidos@demo.local', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Айдос Нурланов"}', now(), now(),
   '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'd0000002-0000-0000-0000-000000000002', 'authenticated', 'authenticated',
   'dana@demo.local', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Дана Сатпаева"}', now(), now(),
   '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'd0000003-0000-0000-0000-000000000003', 'authenticated', 'authenticated',
   'erlan@demo.local', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Ерлан Жумабеков"}', now(), now(),
   '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'd0000004-0000-0000-0000-000000000004', 'authenticated', 'authenticated',
   'madina@demo.local', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Мадина Ахметова"}', now(), now(),
   '', '', '', '', '', '', '')
on conflict (id) do update set
  confirmation_token = excluded.confirmation_token,
  recovery_token = excluded.recovery_token,
  email_change_token_new = excluded.email_change_token_new,
  email_change = excluded.email_change,
  email_change_token_current = excluded.email_change_token_current,
  phone_change = excluded.phone_change,
  phone_change_token = excluded.phone_change_token;

-- GoTrue ищет пользователя по identities при password-логине.
-- ON CONFLICT без списка колонок — ловит конфликт по уникальному (provider, provider_id),
-- id у identities всегда новый (gen_random_uuid()), поэтому конфликтовать он сам не может.
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values
  (gen_random_uuid(), 'd0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001',
   '{"sub":"d0000001-0000-0000-0000-000000000001","email":"aidos@demo.local"}', 'email', now(), now(), now()),
  (gen_random_uuid(), 'd0000002-0000-0000-0000-000000000002', 'd0000002-0000-0000-0000-000000000002',
   '{"sub":"d0000002-0000-0000-0000-000000000002","email":"dana@demo.local"}', 'email', now(), now(), now()),
  (gen_random_uuid(), 'd0000003-0000-0000-0000-000000000003', 'd0000003-0000-0000-0000-000000000003',
   '{"sub":"d0000003-0000-0000-0000-000000000003","email":"erlan@demo.local"}', 'email', now(), now(), now()),
  (gen_random_uuid(), 'd0000004-0000-0000-0000-000000000004', 'd0000004-0000-0000-0000-000000000004',
   '{"sub":"d0000004-0000-0000-0000-000000000004","email":"madina@demo.local"}', 'email', now(), now(), now())
on conflict do nothing;

-- ===== поездка и участники =====
-- ON CONFLICT DO NOTHING ниже и далее — seed.sql может быть применён повторно
-- (например, supabase db push --include-seed на уже засеянном remote), и не должен
-- падать на дублях или плодить вторые копии demo-данных.

insert into public.trips (id, title, description, start_date, end_date, base_currency, created_by) values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Турция 2026',
   'Стамбул, Каппадокия и Анталья — 8 дней вчетвером.', '2026-10-12', '2026-10-19', 'KZT',
   'd0000001-0000-0000-0000-000000000001')
on conflict (id) do nothing;

insert into public.trip_members (trip_id, user_id, role) values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'd0000001-0000-0000-0000-000000000001', 'organizer'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'd0000002-0000-0000-0000-000000000002', 'member'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'd0000003-0000-0000-0000-000000000003', 'member'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'd0000004-0000-0000-0000-000000000004', 'member')
on conflict do nothing;

-- ===== расходы =====

insert into public.expenses (
  id, trip_id, payer_id, title, category, expense_date,
  amount_original_minor, currency, rate_to_base, amount_base_minor, split_type, created_by
) values
  ('e0000001-0000-0000-0000-000000000001', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
   'd0000001-0000-0000-0000-000000000001', 'Перелёт Алматы — Стамбул', 'transport', '2026-10-12',
   20000000, 'KZT', 1, 20000000, 'equal', 'd0000001-0000-0000-0000-000000000001'),
  ('e0000002-0000-0000-0000-000000000002', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
   'd0000002-0000-0000-0000-000000000002', 'Отель в Стамбуле', 'accommodation', '2026-10-12',
   37600000, 'KZT', 1, 37600000, 'equal', 'd0000002-0000-0000-0000-000000000002'),
  ('e0000003-0000-0000-0000-000000000003', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
   'd0000004-0000-0000-0000-000000000004', 'Ужин в Стамбуле', 'food', '2026-10-13',
   2400000, 'KZT', 1, 2400000, 'exact', 'd0000004-0000-0000-0000-000000000004'),
  ('e0000004-0000-0000-0000-000000000004', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
   'd0000003-0000-0000-0000-000000000003', 'Полёт на воздушном шаре', 'activities', '2026-10-17',
   4050000, 'KZT', 1, 4050000, 'equal', 'd0000003-0000-0000-0000-000000000003'),
  ('e0000005-0000-0000-0000-000000000005', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
   'd0000001-0000-0000-0000-000000000001', 'Такси до кемпинга', 'transport', '2026-10-16',
   100000, 'KZT', 1, 100000, 'equal', 'd0000001-0000-0000-0000-000000000001'),
  ('e0000006-0000-0000-0000-000000000006', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
   'd0000004-0000-0000-0000-000000000004', 'Обед в Анталье', 'food', '2026-10-17',
   800000, 'KZT', 1, 800000, 'equal', 'd0000004-0000-0000-0000-000000000004')
on conflict (id) do nothing;

insert into public.expense_splits (expense_id, user_id, share_minor) values
  -- Перелёт: поровну на всех четверых.
  ('e0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 5000000),
  ('e0000001-0000-0000-0000-000000000001', 'd0000002-0000-0000-0000-000000000002', 5000000),
  ('e0000001-0000-0000-0000-000000000001', 'd0000003-0000-0000-0000-000000000003', 5000000),
  ('e0000001-0000-0000-0000-000000000001', 'd0000004-0000-0000-0000-000000000004', 5000000),
  -- Отель: поровну на всех четверых.
  ('e0000002-0000-0000-0000-000000000002', 'd0000001-0000-0000-0000-000000000001', 9400000),
  ('e0000002-0000-0000-0000-000000000002', 'd0000002-0000-0000-0000-000000000002', 9400000),
  ('e0000002-0000-0000-0000-000000000002', 'd0000003-0000-0000-0000-000000000003', 9400000),
  ('e0000002-0000-0000-0000-000000000002', 'd0000004-0000-0000-0000-000000000004', 9400000),
  -- Ужин: точными суммами (EXP-04) — Мадина заказала больше остальных.
  ('e0000003-0000-0000-0000-000000000003', 'd0000001-0000-0000-0000-000000000001', 500000),
  ('e0000003-0000-0000-0000-000000000003', 'd0000002-0000-0000-0000-000000000002', 500000),
  ('e0000003-0000-0000-0000-000000000003', 'd0000003-0000-0000-0000-000000000003', 500000),
  ('e0000003-0000-0000-0000-000000000003', 'd0000004-0000-0000-0000-000000000004', 900000),
  -- Воздушный шар: только Айдос, Дана, Ерлан (без Мадины).
  ('e0000004-0000-0000-0000-000000000004', 'd0000001-0000-0000-0000-000000000001', 1350000),
  ('e0000004-0000-0000-0000-000000000004', 'd0000002-0000-0000-0000-000000000002', 1350000),
  ('e0000004-0000-0000-0000-000000000004', 'd0000003-0000-0000-0000-000000000003', 1350000),
  -- Такси: BR-02, floor(100000/3)=33333, остаток 1 — первому по порядку вступления (Айдос).
  ('e0000005-0000-0000-0000-000000000005', 'd0000001-0000-0000-0000-000000000001', 33334),
  ('e0000005-0000-0000-0000-000000000005', 'd0000002-0000-0000-0000-000000000002', 33333),
  ('e0000005-0000-0000-0000-000000000005', 'd0000003-0000-0000-0000-000000000003', 33333),
  -- Обед в Анталье: один участник.
  ('e0000006-0000-0000-0000-000000000006', 'd0000004-0000-0000-0000-000000000004', 800000)
on conflict (expense_id, user_id) do nothing;

-- ===== перевод (BAL-04) — уже отмечен, пригодится для проверки отмены (BAL-05) =====

insert into public.settlements (id, trip_id, from_user, to_user, amount_minor, settled_on, created_by) values
  ('50000001-0000-0000-0000-000000000001', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'd0000004-0000-0000-0000-000000000004',
   'd0000002-0000-0000-0000-000000000002', 2000000, '2026-10-18', 'd0000004-0000-0000-0000-000000000004')
on conflict (id) do nothing;
