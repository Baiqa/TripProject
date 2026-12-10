# TripProject

Веб-приложение для совместного планирования сложных групповых путешествий и разделения бюджета. Курсовой проект (см. `docs/tz.md`).

Статус на 10.12.2026: сквозной MVP — регистрация, поездки, сегменты и маршрут, расходы (поровну / точными суммами), балансы и минимальные переводы, приглашения и управление участниками. Итог семестра и комплект передачи — `docs/team/zadanie-15-*` (задание 15 УиККРПО).

## Назначение продукта

Группа из 2–20 человек планирует поездку, где состав участников меняется по сегментам маршрута. Расход по умолчанию делится между участниками сегмента, приложение считает баланс каждого и предлагает минимальный набор переводов, после которого все в расчёте (BR-05, BR-06).

## Требования к среде

- Node.js 20+ (CI использует 24), npm.
- Docker Desktop — для локального Supabase (`npx supabase start`).
- Для E2E: `npx playwright install chromium`.
- ОС: Windows 10+, macOS или Linux.

## Доступы

Пароли, токены и ключи в репозитории не хранятся. Для локального запуска ключи выдаёт сам `npx supabase start`. Доступ к облачному проекту Supabase, Vercel и настройкам GitHub-репозитория выдаёт владелец репозитория (Байгабатов М.) по запросу: приглашением в соответствующую организацию, не пересылкой ключей. Ключ `service_role` никогда не попадает в клиентский код и в `NEXT_PUBLIC_*`.

## Демо-данные

`npx supabase db reset` загружает `supabase/seed.sql`: тестовых пользователей и демо-поездку из раздела 14 ТЗ. Логины тестовых пользователей — в `supabase/seed.sql`.

## Стек

Next.js (App Router) + TypeScript strict · Tailwind CSS + shadcn/ui · TanStack Query · react-hook-form + Zod · Supabase (Postgres, Auth, RLS, Realtime, Storage) через `@supabase/ssr` · Vitest · pgTAP · Playwright · Vercel · GitHub Actions.

Полный контекст, бизнес-правила и структура — в [`CLAUDE.md`](./CLAUDE.md) и [`docs/tz.md`](./docs/tz.md).

Правила работы с ветками, коммитами и PR — в [`CONTRIBUTING.md`](./CONTRIBUTING.md). Матрица компетенций команды и распределение функций (задание 4) — в [`docs/team/zadanie-4-otchet.docx`](./docs/team/zadanie-4-otchet.docx).

## Документация

| Документ | Что внутри |
|---|---|
| [`docs/tz.md`](./docs/tz.md) | Полное техническое задание: требования (`EXP-04`, `BR-02` и т.д.), бизнес-правила, разделы 1–14 |
| [`docs/er-diagram.md`](./docs/er-diagram.md) | ER-диаграмма базы данных (раздел 8 ТЗ) — таблицы, связи, инварианты (`BR-04`, `BR-08`, `BR-11`) |
| [`docs/mockups.md`](./docs/mockups.md) | Макеты всех экранов (раздел 9 и 13.5 ТЗ) — рабочие страницы Next.js на мок-данных, скриншоты 360px и 1280px для каждого маршрута |

## Запуск локально

Требуется: Node.js 20+, Docker Desktop (для локального Supabase).

```bash
npm install

# в отдельном терминале — локальный Supabase (нужен запущенный Docker)
npx supabase start
# выведет API_URL, ANON_KEY, SERVICE_ROLE_KEY — скопируйте их в .env.local (см. .env.example)

cp .env.example .env.local   # и заполните значениями из вывода supabase start

npm run dev                  # http://localhost:3000
```

Остановить локальный Supabase: `npx supabase stop`.

## Команды

```bash
npm run dev             # dev-сервер
npm run build
npm run lint
npm run typecheck       # tsc --noEmit
npm run test            # Vitest
npm run test:e2e        # Playwright
npm run db:types        # supabase gen types typescript --local > src/types/database.ts

npx supabase start      # локальный Supabase (нужен запущенный Docker)
npx supabase db reset   # пересоздать локальную БД из миграций + seed.sql
npx supabase migration new <name>
npx supabase test db    # pgTAP-тесты из supabase/tests
```

## Деплой (Vercel)

Автоматического деплоя из этого окружения нет — проект нужно подключить вручную:

1. Зайти на [vercel.com](https://vercel.com), импортировать репозиторий.
2. Указать переменные окружения из `.env.example` (значения — из вашего Supabase-проекта, не из локального `supabase start`).
3. Deploy. Framework Preset определится автоматически (Next.js).

## Структура

См. раздел «Структура» в [`CLAUDE.md`](./CLAUDE.md).
