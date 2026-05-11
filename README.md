# lumi-tasks-backend

NestJS backend for Lumi Tasks. Auth and business logic live here. Supabase is used as Postgres only.

## Setup

```bash
pnpm install
cp .env.example .env
pnpm prisma:generate
```

Fill `.env` with Supabase Postgres connection values. Keep `.env` private.

Useful Supabase CLI commands:

```bash
pnpm supabase login --token <SUPABASE_PAT>
pnpm supabase link --project-ref <PROJECT_REF> --password <DB_PASSWORD>
pnpm prisma:migrate
```

## Run

```bash
pnpm start:dev
```

API prefix: `/api/v1`

Swagger: `/api/docs`

Health: `/api/v1/health`

## Checks

```bash
pnpm build
pnpm lint
pnpm test
pnpm test:e2e
```

## Auth

- `POST /api/v1/auth/email/code`
- `POST /api/v1/auth/email/verify`
- `POST /api/v1/auth/google`
- `POST /api/v1/auth/apple`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

In dev, email codes are printed in backend logs as `LUMI_EMAIL_CODE`.
