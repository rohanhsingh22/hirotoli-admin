# HiRotoli Admin Console (`hirotoli-admin`)

Independently deployable React + TypeScript + Vite + Tailwind CSS admin frontend.
Uses the **existing** NestJS API, realtime/worker apps, PostgreSQL/Prisma and Redis.
No second backend or database. See `doc/HiRotoli_Admin_Console_Master_Plan.md` (v1.0, 27 Sep 2026).

Adjacent repositories (local examples):

- Social frontend: `E:\frontend` (`HiRotoli` 0.1.0, React 19 + Vite 8, port 3000)
- Backend: `E:\backend` (`social-chat-backend` 0.1.0, NestJS 11, API port 3010 in this workspace)
- This admin app: `E:\admin-frontend` (dev port **5174**, prod concept `admin.hirotoli.com`)

## Setup

```powershell
cp .env.example .env.local   # edit values, never commit secrets
npm install
npm run dev -- --port 5174
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev -- --port 5174` | Local admin web |
| `npm run lint` | ESLint, zero warnings |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest run |
| `npm run build` | typecheck + production build |
| `npm run e2e` | Playwright smoke (requires preview build) |

Backend (in `E:\backend`): `npm run start:dev`, `start:dev:realtime`, `start:dev:worker`;
`npm run prisma:migrate`. Never point a local admin dashboard at production write APIs.

## Environment

See `.env.example`. Set `VITE_API_BASE_URL` to the backend's `API_BASE_URL` and
`VITE_ADMIN_APP_URL` to the backend's `ADMIN_APP_BASE_URL`. Use `VITE_USE_MOCK_API=false`
for staff sign-in and session restoration.
Optional: `VITE_SENTRY_DSN`,
`VITE_AI_COPILOT_ENABLED` (default `false`), `VITE_ENV_LABEL`.

## Docs

- `docs/IMPLEMENTATION_STATUS.md` — phase checklist, files changed, test evidence
- `docs/API_CONTRACTS.md` — existing vs proposed endpoints, DTOs, permissions
- `docs/SECURITY_DECISIONS.md` — cookie/session, MFA, role matrix, retention
- `docs/DB_MIGRATIONS.md` — migration plan (no migrations executed in Phase 0)
- `docs/AI_DESIGN.md` — provider-agnostic v1 plan, feature-flagged
- `docs/RUNBOOK.md` — deploy, bootstrap owner, incident response
- `docs/QA_REPORT.md` — commands actually run, pass/fail, known limits
- `docs/DECISIONS.md` — audit discrepancies and choices needing owner approval
