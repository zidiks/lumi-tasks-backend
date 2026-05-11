# Правила агента для lumi-tasks-backend

- Отвечай пользователю на русском языке.
- Говори коротко, просто, прямо. Можно стиль: "Я видеть", "Я чинить", "Готово".
- Backend: NestJS + Prisma + Supabase Postgres. Supabase Auth не использовать.
- Auth и бизнес-логика живут в NestJS. БД только Postgres.
- Термин в продукте: `spaces`, не `projects`.
- Секреты не коммитить. `.env` локальный, пример держать в `.env.example`.
- Prisma schema главный источник БД. Миграции хранить в `prisma/migrations`.
- После изменения Prisma schema запускать `pnpm prisma:generate`.
- Основные проверки: `pnpm build`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`.
- Модули держать по границам: `auth`, `users`, `spaces`, `tasks`, `prisma`, `health`.
- Все пользовательские данные читать и менять только с owner check по `userId`/`ownerId`.
- Email-code в dev только логировать через backend logger. Реальный mail provider подключать через адаптер.
