# API Contracts — HiRotoli Admin Console

Conventions: existing backend returns `envelope(...)` → `{ data: … }`.
Proposed admin v1 follows the same envelope. Lists: `limit` default 20 max 100,
cursor pagination `{ items, nextCursor, hasMore }`, UTC transport, `requestId` for
diagnostics, `idempotencyKey` on retried writes, `Cache-Control: no-store` on admin reads.

## 1. Existing backend contracts (verified in `E:\backend`, 27 Sep 2026)

Base: `VITE_API_BASE_URL` (example `http://localhost:3000`). Auth: bearer access token
(in-memory) + `refresh_token` cookie, `credentials: include`, refresh-on-401.

| Method & path | DTO / query | Response `data` | Notes |
|---|---|---|---|
| `GET /admin/reports?status=&limit=` | `ReportStatus?` | `{ reports: Report[] }` | Guard: admin OR moderator (too broad) |
| `POST /admin/reports/:id/resolve` | `{ status }` (`ReportStatusDto`) | `{ report: Report }` | Audit via `ModerationAction` |
| `GET /admin/thought-reports?status=&limit=` | same | `{ reports: ThoughtReport[] }` | Separate source; unify in Phase 3 |
| `POST /admin/thought-reports/:id/resolve` | `{ status }` | `{ report: ThoughtReport }` | — |
| `POST /admin/users/:id/mute` | `AdminActionDto` (reason optional today) | `{ user: User }` | Require reason in Phase 2 |
| `POST /admin/users/:id/unmute` | `AdminActionDto` | `{ user: User }` | — |
| `POST /admin/users/:id/ban` | `AdminActionDto` | `{ user: User }` | — |
| `POST /admin/users/:id/unban` | `AdminActionDto` | `{ user: User }` | — |
| `DELETE /admin/channel-messages/:id` | `AdminActionDto` (body on DELETE) | `{ message }` | Soft-delete + invalidate |
| `DELETE /admin/direct-messages/:id` | `AdminActionDto` | `{ message }` | Minimum-necessary access only |
| `DELETE /admin/thoughts/:id` | `AdminActionDto` | `{ thought }` | — |
| `POST /admin/channels` | `CreateChannelDto` | `{ channel }` | Protect Toli channels (Phase 4) |
| `PATCH /admin/channels/:id` | `UpdateChannelDto` | `{ channel }` | — |
| `GET /admin/banned-words` | — | `{ bannedWords: BannedWord[] }` | `word/severity/isActive` only |
| `POST /admin/banned-words` | `CreateBannedWordDto` | `{ bannedWord }` | — |
| `PATCH /admin/banned-words/:id` | `UpdateBannedWordDto` | `{ bannedWord }` | — |
| `DELETE /admin/banned-words/:id` | — | `{ bannedWord }` | — |
| `POST /admin/legal-notices` | `LegalNoticeDto` (`userId` + title/body) | `{ notification }` | Single-recipient only |
| `GET /health` | — | `{ status, database, redis, timestamp }` | Public; ops detail stays protected |

Do not rename/break these until consumers migrate. `AdminActionDto.reason` enforcement
(required on consequential writes) lands with Phase 1/2 DTO validation.

## 2. Proposed contracts (Phase 1 auth: IMPLEMENTED in `E:\backend`)

Backend status 27 Sep 2026: all auth/session/staff routes below exist
(`AdminAuthController`, `AdminAuthGuard` + `AdminPermissionsGuard`,
`AdminAuthService`, TOTP + recovery codes, `admin:bootstrap-owner` CLI,
migration `20260927000000_phase1_admin_auth`). Frontend Phase 1 wires
login/MFA/sessions/staff to these. Phase 2 reads (overview/users/audit) are
IMPLEMENTED in `E:\backend` (`AdminReadsService`, `AdminController`,
`20260927085228_phase2_admin_reads`) and wired in this repo; cases/content/
channels/tolis/analytics/ops/AI stay mocked to later phases.

```
GET    /admin/auth/start/google          # IMPLEMENTED — browser redirect
GET    /admin/auth/callback/google       # IMPLEMENTED — sets MFA-pending cookie, redirects
POST   /admin/auth/mfa/challenge         # legacy name; implemented as /admin/auth/mfa/verify
POST   /admin/auth/mfa/verify            # IMPLEMENTED — TOTP or recovery code → session
POST   /admin/auth/mfa/setup             # IMPLEMENTED — returns otpauth URI + recovery codes
POST   /admin/auth/mfa/enroll            # IMPLEMENTED — confirms enrollment → session
POST   /admin/auth/refresh               # IMPLEMENTED — single-use rotation
POST   /admin/auth/logout                # IMPLEMENTED
GET    /admin/me                         # IMPLEMENTED — identity + permissions + MFA/session meta
GET    /admin/mfa/status                 # IMPLEMENTED — enrollment + codes remaining
GET    /admin/sessions                   # IMPLEMENTED
DELETE /admin/sessions/:id               # IMPLEMENTED (owner may revoke others')
GET    /admin/staff                      # IMPLEMENTED (owner)
POST   /admin/staff/invitations          # IMPLEMENTED (owner)
GET    /admin/staff/invitations          # IMPLEMENTED (owner)
DELETE /admin/staff/invitations/:id      # IMPLEMENTED (owner)
POST   /admin/staff/invitations/:token/accept  # IMPLEMENTED (pending-cookie auth)
POST   /admin/staff/role-change          # IMPLEMENTED (owner, last-owner lockout)
POST   /admin/staff/mfa/reset            # IMPLEMENTED (owner)
GET    /admin/overview?from=&to=         # IMPLEMENTED (Phase 2, wired)
GET    /admin/users?search=&status=&role=&cursor=&limit=  # IMPLEMENTED (Phase 2, wired)
GET    /admin/users/:id                  # IMPLEMENTED (Phase 2, wired)
GET    /admin/users/:id/moderation-history  # IMPLEMENTED (Phase 2, wired)
POST   /admin/users/:id/mute             # IMPLEMENTED — wired via sanctionUser
POST   /admin/users/:id/unmute           # IMPLEMENTED — wired via sanctionUser
POST   /admin/users/:id/ban              # IMPLEMENTED — wired via sanctionUser
POST   /admin/users/:id/unban            # IMPLEMENTED — wired via sanctionUser
POST   /admin/users/:id/role-change      # Owner staff API (Phase 1 staff, not user self-service)
GET    /admin/moderation/cases?state=&type=&assignee=&cursor=  # IMPLEMENTED (Phase 3, wired)
GET    /admin/moderation/cases/:id       # IMPLEMENTED (Phase 3, wired; id double-encoded)
POST   /admin/moderation/cases/:id/claim  # IMPLEMENTED (reports.assign, 409 on double-claim)
POST   /admin/moderation/cases/:id/resolve  # IMPLEMENTED (reports.resolve, reason + expectedReviewedAt, 409 stale)
GET    /admin/content/thoughts?search=&status=&cursor=  # IMPLEMENTED (Phase 3, wired)
GET    /admin/content/channel-messages?channelId=&cursor=  # IMPLEMENTED (Phase 3, wired; no DM list)
GET    /admin/channels                   # IMPLEMENTED (Phase 4, wired; channels.read)
GET    /admin/channels/:id/metrics       # IMPLEMENTED (Phase 4, wired; channels.read)
GET    /admin/tolis/overview             # IMPLEMENTED (Phase 4, wired; toli.system.read)
POST   /admin/banned-words/preview       # IMPLEMENTED (Phase 4, wired; dictionary.write, no write)
GET    /admin/legal-notices?cursor=&limit=  # IMPLEMENTED (Phase 4, wired; notices.publish history)
GET    /admin/analytics/overview?from=&to=  # IMPLEMENTED (Phase 5, wired; analytics.read, 92d cap)
GET    /admin/analytics/activity?from=&to=&granularity=  # IMPLEMENTED (Phase 5, wired; day|week)
GET    /admin/ops/health                 # IMPLEMENTED (Phase 5, wired; ops.read, fail-soft)
GET    /admin/ops/queues                 # IMPLEMENTED (Phase 5, wired; ops.read)
GET    /admin/ops/failed-jobs?cursor=    # IMPLEMENTED (Phase 5, wired; ops.read, redacted)
GET    /admin/channels?cursor=
GET    /admin/channels/:id/metrics
GET    /admin/tolis/overview
GET    /admin/audit?actorId=&action=&from=&to=&cursor=  # IMPLEMENTED (Phase 2, wired)
GET    /admin/analytics/overview?from=&to=
GET    /admin/analytics/activity?from=&to=&granularity=
GET    /admin/ops/health
GET    /admin/ops/queues
GET    /admin/ops/failed-jobs?cursor=
POST   /admin/ai/report-summary
POST   /admin/ai/ask
GET    /admin/ai/interactions?cursor=
POST   /admin/ai/proposals/:id/approve
POST   /admin/ai/proposals/:id/reject
```

## 3. Phase 0 mocked contract (this repo, `src/api/`)

`VITE_USE_MOCK_API=true` serves typed mocks with identical shapes:

- `getAdminMe` → `AdminMe` (owner preview)
- `getOverview` → `OverviewMetrics` + `source: "mock"` + `lastUpdatedAt`
- `listUsers` / `listCases` / `listAudit` → `{ items, nextCursor: null, hasMore: false }`

Frontend error mapping: `401` → refresh once then `/login`; `403` → `/access-denied`;
`409` → stale-action dialog (Phase 3); `429` → backoff affordance. RTK tags:
`AdminSession, Overview, Users, User, Cases, Case, Content, Channels, Tolis,
Dictionary, Announcements, Analytics, Audit, Health, AI`.

## 4. Route → permission matrix (Phase 0 remainder, verified 27 Sep 2026)

Frontend gates (`src/app/router.tsx` + `src/lib/permissions.ts`) mirror the
backend authority (`E:\backend\src\modules\admin\auth\admin-permissions.ts`).
Backend enforces on every request via `AdminAuthGuard` + `AdminPermissionsGuard`.

| Frontend route | Permission | Owner | Admin | Moderator |
|---|---|:---:|:---:|:---:|
| `/overview` | `overview.read` | Y | Y | Y |
| `/ai` | `ai.use` | Y | Y | Y |
| `/analytics` | `analytics.read` | Y | Y | — |
| `/moderation`, `/content` | `reports.read` | Y | Y | Y |
| `/users` | `users.read` | Y | Y | Y |
| `/dictionary` | `dictionary.write` | Y | Y | — |
| `/channels` | `channels.read` | Y | Y | — |
| `/tolis` | `toli.system.read` | Y | Y | — |
| `/announcements` | `notices.publish` | Y | Y | — |
| `/audit` | `audit.read` | Y | Y | — |
| `/staff` | `staff.manage` | Y | — | — |
| `/settings` | — (any staff) | Y | Y | Y |
| `/health` | `ops.read` | Y | Y | — |

Existing backend admin operations and their guards (`AdminController`):
`reports.read` → `GET /admin/reports`, `GET /admin/thought-reports`;
`reports.resolve` → `POST …/resolve`; `users.mute` → mute/unmute;
`users.ban` → ban/unban; `content.remove` → delete channel/DM/thought;
`channels.write` → channel CRUD; `dictionary.write` → banned-word CRUD;
`notices.publish` → legal notices. `AdminActionDto.reason` is now required
(Phase 1) on all consequential writes.

## 5. Architecture (Phase 0 remainder)

```
browser (admin.hirotoli.com :5174)
  → React admin frontend (this repo, static hosting, SPA fallback)
  → NestJS API (:3000) — /admin/* only via AdminAuthGuard (aud hirotoli-admin
    + AdminSession DB lookup: revocation, expiry, idle, MFA, role-staleness)
    + AdminPermissionsGuard (per-route permissions, §4 matrix)
  → PostgreSQL/Prisma (users, AdminSession/MFA/invites/audit) + Redis
    (session-cache invalidation, queues) + realtime/worker (existing apps)
```

Privileged cookies are host-only (`admin_refresh_token` path `/`,
`admin_mfa_pending` path `/admin/auth`, `SameSite=Lax`, `Secure` in prod,
no `Domain` attribute). Access token travels as `Bearer` in memory only.
Cookie writes additionally require `Origin` allowlist or `X-Requested-With`.
Social JWTs (aud `hirotoli-client`, `Session` table) never authorize admin routes.
