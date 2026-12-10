# TripProject

Веб-приложение для совместного планирования групповых поездок и разделения бюджета. Маршрут состоит из сегментов с разным составом участников; расходы делятся между участниками, балансы и минимальный список переводов считаются автоматически. Курсовой проект (Университет Туран, защита — январь 2027), полное ТЗ — [`docs/tz.md`](./docs/tz.md).

**Версия:** `v1.0.0` (итоговый срез 18.12.2026) · **Прототип:** https://tripproject-eta.vercel.app

## Что работает в v1.0.0

| Область | Требования ТЗ |
|---|---|
| Регистрация, вход, восстановление пароля, профиль, защита маршрутов | AUTH-01…05 |
| Поездки: создание, список (предстоящие / текущие / прошедшие), настройки, удаление, обзор | TRIP-01…05 |
| Приглашение по ссылке, роли, исключение, выход только при нулевом балансе | MEM-01…07, BR-09 |
| Сегменты с разным составом и таймлайн маршрута, элементы маршрута | SEG-01…05, ITEM-01…02 |
| Расходы поровну и точными суммами (атомарно через RPC `create_expense` / `update_expense`) | EXP-03, EXP-04, EXP-06, EXP-07 |
| Балансы, рекомендуемые переводы, отметка и отмена перевода | BAL-01…05 |

**Пока нет** (передано в Этап 2, см. `docs/team/zadanie-15-reestr-trassirovka.xlsx`, лист «Итоговый бэклог»): привязка расхода к сегменту (EXP-01/02/05), передача роли организатора (MEM-08), мультивалютность и другие требования S/C.

## Требования к среде

- Node.js 20+ (CI использует 24), npm
- Docker Desktop — для локального Supabase
- Supabase CLI запускается через `npx supabase` (CI закрепляет версию 3.6.0)
- Для E2E — браузеры Playwright (`npx playwright install chromium`)
- ОС: Windows 10+, macOS или Linux

## Запуск локально

```bash
npm ci

# в отдельном терминале, при запущенном Docker
npx supabase start            # поднимет Postgres, Auth и применит миграции + seed.sql
cp .env.example .env.local    # вписать API URL и anon key из вывода supabase start

npm run dev                   # http://localhost:3000
```

Демо-пользователи и демо-поездка создаются из `supabase/seed.sql` (раздел 14 ТЗ); `npx supabase db reset` загружает их заново, логины тестовых пользователей — в самом `seed.sql`. Остановить Supabase: `npx supabase stop`.

## Проверки

```bash
npm run typecheck && npm run lint && npm run test   # типы, линтер, Vitest
npx vitest run --coverage                           # покрытие src/lib/money (порог 90%)
npx supabase db reset && npx supabase test db       # миграции + pgTAP (RLS, RPC)
npm run test:e2e                                    # Playwright: сам собирает и запускает приложение, нужен запущенный Supabase
```

CI (GitHub Actions, `.github/workflows/ci.yml`) на каждый push и PR выполняет lint, typecheck, Vitest, build, pgTAP и E2E.

## Доступы

Пароли, ключи и личные данные в репозиторий не входят (`.env*` в `.gitignore`). Доступ к облачному проекту Supabase и проекту Vercel выдаёт Байгабатов М. приглашением в организацию; ключи берутся в панели Supabase (Project Settings → API) и вписываются в `.env.local` по образцу `.env.example`. Ключ `service_role` никогда не попадает в `NEXT_PUBLIC_*`.

## Деплой

Прототип развёрнут на Vercel из ветки `main`. Переменные окружения проекта Vercel — те же, что в `.env.example`, со значениями облачного Supabase. В Supabase → Authentication → URL Configuration должны быть указаны Site URL и Redirect URL прод-домена.

## Документация

| Документ | Что внутри |
|---|---|
| [`docs/tz.md`](./docs/tz.md) | Техническое задание: требования, бизнес-правила, этапы |
| [`docs/er-diagram.md`](./docs/er-diagram.md) | ER-диаграмма базы данных |
| [`docs/mockups.md`](./docs/mockups.md) | Макеты экранов, скриншоты 360 px и 1280 px |
| [`docs/team/`](./docs/team/) | Отчёты по дисциплине УиККРПО (задания 4–15): устав, бэклог, планы, контракт, контроль ресурсов и затрат |
| [`docs/team/zadanie-15-reestr-trassirovka.xlsx`](./docs/team/zadanie-15-reestr-trassirovka.xlsx) | Реестр артефактов, трассировка, итоговый бэклог, дорожная карта, журналы CR/RES/RISK/ISSUE |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | Ветки, коммиты, PR и проверка изменений |
| [`CLAUDE.md`](./CLAUDE.md) | Правила кода, денег и базы данных |

## Стек

Next.js (App Router) + TypeScript strict · Tailwind CSS + shadcn/ui · TanStack Query · react-hook-form + Zod · Supabase (Postgres, Auth, RLS, Realtime, Storage) через `@supabase/ssr` · Vitest · pgTAP · Playwright · Vercel · GitHub Actions.

## Структура

См. раздел «Структура» в [`CLAUDE.md`](./CLAUDE.md).
