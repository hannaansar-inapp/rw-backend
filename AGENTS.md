# Backend Agent Rules

Node/Express + TypeScript API in an Nx workspace, Prisma 4 on PostgreSQL. This is the `backend` member of the Realworld workspace.

## Layout

- `src/app/routes/<domain>/` — one folder per domain: `<domain>.controller.ts` (routes and auth middleware), `<domain>.service.ts` (Prisma queries and business logic), `<domain>.mapper.ts` (response shaping), `<domain>.model.ts` (types).
- `src/app/routes/routes.ts` — mounts controllers under `/api`.
- `src/app/models/http-exception.model.ts` — throw `HttpException(status, body)` for expected errors.
- `src/app/routes/auth/auth.ts` — `auth.required` / `auth.optional`; the reader id is `req.auth?.user?.id`.
- `src/prisma/schema.prisma` and `src/prisma/migrations/` — schema and migrations.
- `src/tests/services/` — Jest service tests with the deep Prisma mock in `src/tests/prisma-mock.ts`.
- `e2e/` — Nx Jest e2e project.

## Commands

- Install: `npm install`
- Generate client: `npx prisma generate`
- Apply migrations: `npx prisma migrate deploy`
- Run: `npx nx serve api`
- Unit tests: `npm test`
- E2E: `npx nx e2e e2e`

## Conventions

1. Keep controller → service → mapper separation. Controllers validate transport concerns and call one service function; services own Prisma access; mappers own response shape.
2. Reuse `articleMapper` for article responses. Do not build ad-hoc article objects; a new article field must be added in the mapper so every endpoint gets it.
3. Use `HttpException` with the intended status for expected failures (404 for missing or invisible resources, 422 for validation). Do not let a Prisma error become a 500 where the requirement defines a status.
4. Take the reader from `req.auth.user.id`. Never accept a user id from a path, query or body.
5. Additive API only: new endpoints and new response fields. Never rename or remove an existing field.
6. Enforce uniqueness and referential rules in the database (Prisma model constraints and FKs), not only in application code.
7. Migrations are additive and each new migration ships with a reviewed `down.sql` beside it. Do not alter existing tables for this feature.
8. Tests: add or extend Jest service tests for every changed service function, and keep the deep-mock pattern. DB constraints and cascades need a real-PostgreSQL test, not the mock.
9. Follow the existing Prettier/ESLint settings. No new runtime dependency without an accepted ADR.
