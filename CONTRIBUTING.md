# Contributing

Welcome! This guide is for anyone (in-house or freelance) continuing work on the Mittyverse app. Read `README.md` for setup and `docs/ARCHITECTURE.md` for how things fit together.

## Workflow

1. Branch from `main`: `feature/<short-name>`, `fix/<short-name>` or `chore/<short-name>`.
2. Keep pull requests small and focused. Describe **what** changed, **why**, and **how you tested it** (screenshots for UI changes, phone and tablet).
3. CI must be green (lint, type check, tests, build) before merging.
4. Squash-merge into `main`.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat(attendance): add month calendar`, `fix(api): reject duplicate holidays`.

## Before you push

```bash
npm run lint
npm run typecheck
npm test
```

Format with Prettier (`npm run format` inside each app). Editor settings are in `.editorconfig`.

## Adding an API feature

1. Update `apps/api/prisma/schema.prisma`, then `npm run db:migrate -- --name <change>` (this also regenerates the Prisma client). Commit the new folder in `prisma/migrations/`.
2. Create or extend a module in `apps/api/src/modules/<name>/`: `schema` (Zod) → `service` (logic) → `controller` → `routes`. Register new routers in `src/routes.ts`.
3. Protect routes with `authenticate` and, where needed, `authorize('MENTOR', 'ADMIN')`.
4. Add a test next to the code (`*.test.ts`, Vitest + Supertest).
5. Document the endpoint in the README table.

## Adding a mobile feature

1. Add response types to `src/types/models.ts`.
2. Add hooks in `src/features/<domain>/<domain>.api.ts` (TanStack Query) with keys from `services/api/queryKeys.ts`.
3. Build UI from `src/components/ui/`. Check the screen at phone width (390px) **and** tablet width (1024px+).
4. Add the screen under `src/app/`. If only one role should reach it, add it to the right `Stack.Protected` group in `src/app/_layout.tsx`.
5. Install native packages with `npx expo install <pkg>` so versions match the Expo SDK.

## Rules of thumb

- The API enforces permissions; the app only hides what users can't use.
- Never return or log passwords, tokens or private onboarding answers.
- Money is stored in paise (integers). Dates for attendance/lessons/holidays are calendar dates (`YYYY-MM-DD`).
- Prefer fewer taps: one-tap actions, sensible defaults, presets.
- No secrets in git. Use `.env` (copied from `.env.example`).
