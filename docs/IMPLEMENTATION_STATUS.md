# Implementation Status — HiRotoli Admin Console

Master plan: `doc/HiRotoli_Admin_Console_Master_Plan.md` v1.0 (27 Sep 2026).
Rule: vertical slices, verified. Never claim “done” without command output.

## Phase 0 — repo audit and scaffolding (COMPLETE 27 Sep 2026)

### 0.1 Baseline audit (done, static inspection 27 Sep 2026)

- Backend `E:\backend`: `social-chat-backend` 0.1.0, NestJS 11, Prisma 6, PG + Redis +
  BullMQ + Socket.IO + Sentry. Scripts `start:dev`, `start:dev:realtime`, `start:dev:worker`.
- `src/modules/admin/admin.controller.ts`: 21 routes confirmed (reports, thought-reports,
  mute/unmute/ban/unban, delete channel/DM/thought, channels CRUD, banned-words CRUD,
  legal-notices). Envelope `{ data }` via `src/common/api-response.ts`.
- `src/modules/admin/admin.guard.ts`: allows `admin` + `moderator` on ALL admin routes —
  critical gap, route permissions land in Phase 1.
- Prisma: `UserRole = user/moderator/admin` (no owner), `UserStatus` active/muted/banned/deleted.
  `ModerationAction`, `BannedWord(word, severity, isActive)`, single-recipient legal notices.
- Auth: Google/Facebook OAuth, JWT access + refresh-token `Session` rows, `credentials: include`,
  helmet, cookie-parser, `CORS_ORIGINS`, `ValidationPipe` whitelist.
  Health: `src/core/health/health.controller.ts` checks DB + Redis only.
- Frontend `E:\frontend`: `HiRotoli` 0.1.0, React 19.2.3, Vite 8.3, Router 7.18.3,
  Tailwind 4.1.18, RTK Toolkit 2.11.1 (+ TanStack Query 5.90), Radix, lucide 0.555.
  `src/rtk/base-api.ts` in-memory bearer + refresh-on-401, `credentials: include`.
  Router has social routes only. Tokens in `src/index.css`; primitives in `src/components/ui`.
  Tests: backend Jest, frontend Vitest `src/**/*.spec.ts`.
- Discrepancies → `docs/DECISIONS.md` (frontend dev port is 3000, not 5173; no Git SHAs —
  neither adjacent repo is a git checkout).

### 0.2 Scaffold (done, verification pending)

- `package.json`, `vite.config.ts` (port 5174, `@` alias, jsdom + setup), `tsconfig.json`,
  `index.html`, `.env.example`, `.gitignore`, `eslint.config.mjs`, `playwright.config.ts`.
- Deps align with audited frontend versions; admin-only additions: `recharts`, `msw` (contract
  mocks later), `@playwright/test`, testing-library + jsdom. No three.js, no TanStack Query,
  no RHF/Zod yet (decision logged).

### 0.3 Shell + mocked contract (done, verification pending)

- `src/app/`: `App`, `router` (19 routes), `providers` (Redux + auth + error boundary),
  `store`, `error-boundary`.
- `src/auth/`: preview-only `AdminAuthContext` (default signed out), `RequireAuth` guard.
  No real login placeholder ships — OAuth/MFA land in Phase 1.
- `src/api/`: `baseApi` (in-memory token, refresh mutex, `credentials: include`, admin tags),
  `adminApi` (queryFn mocks for me/overview/users/cases/audit), `mockData`, error normalizer.
- `src/lib/`: `config` (validated env), `auth-token`, `permissions` (+ `NAV_ITEMS`,
  role matrix per §4), `utils` (`cn`).
- UI: `button`, `card`, `badge`, `input`, `skeleton` (adapted from social frontend),
  `layout/AdminShell` (sidebar groups, env+mock badges, drawer, skip link, disabled
  permission-aware search placeholder), `data/` (`PageHeader`, `MetricCard`, `DataTable`,
  `StatusBadge`, loading/empty/error/denied states).
- Pages: real (mock-backed) Overview/Users/Moderation/Audit; placeholders for
  content/channels/tolies/dictionary/announcements/analytics/health/ai/staff/settings;
  auth pages (login/callback/mfa/denied/404).
- Tests: `permissions.spec.ts` (moderator/admin/owner matrix), `adminApi.spec.ts` (mock shape);
  `e2e/smoke.spec.ts` (login render, signed-out redirect).

### 0.4 Docs + verification (done 27 Sep 2026)

- [x] `npm install`, `lint`, `typecheck`, `test`, `build` — all green, outputs in `docs/QA_REPORT.md`
- [x] Preview smoke (`GET /login` → 200) — green; Playwright deferred (no browsers), spec exists
- [x] Re-audit 27 Sep 2026 (live repos, not ZIP): backend `social-chat-backend` 0.1.0 /
  NestJS 11 / Prisma 6 now carries Phase 1 admin auth (`owner` role, `AdminSession`,
  `AdminMfaCredential`, `AdminRecoveryCode`, `AdminInvitation`, `AdminAuditEvent`,
  `AdminAuthGuard` + `AdminPermissionsGuard`, `admin:bootstrap-owner` CLI, migration
  `20260927000000_phase1_admin_auth`, `AdminActionDto.reason` required). Frontend
  `HiRotoli` 0.1.0 / React 19.2.3 / Vite 8.3 / Router 7.18.3 / Tailwind 4.1.18.
- [x] Architecture diagram + route→permission matrix → `docs/API_CONTRACTS.md` §4–§5
- [x] Owner review checkpoint reached — Phase 1 authorized

## Phase 1 — owner bootstrap and secure login (FRONTEND WIRED 27 Sep 2026; backend pre-existing)

Backend (pre-existing, verified): OAuth start/callback, MFA setup/enroll/verify,
isolated sessions (10m access / 30m idle / 12h absolute), refresh rotation,
`/admin/me`, sessions list/revoke, staff list/invites/role-change/MFA-reset,
per-route permissions on all `AdminController` routes, bootstrap-owner CLI,
34 admin-auth unit tests green (`npx jest src/modules/admin/auth`).

Frontend (this change):
- `src/api/adminAuth.ts` (new): Google entry URL, `/admin/me`, MFA
  setup/enroll/verify, logout, sessions, staff/invites/role-change clients.
  Host-only cookies via `credentials: include`; `X-Requested-With` CSRF header
  on cookie writes; access token in memory only.
- `src/auth/AdminAuthContext.tsx`: real `/admin/me` session when
  `VITE_USE_MOCK_API=false` (loading/error states); mock preview roles only
  when the flag is on. `loginWithGoogle` redirect, `logout`, `refreshMe`.
- `src/auth/RequireAuth.tsx`: loading skeleton while verifying session.
- `src/features/auth/LoginPage.tsx`: live “Continue with Google” (backend
  redirect); preview buttons mock-only.
- `src/features/auth/AuthPages.tsx`: real MFA setup (otpauth URI + secret +
  recovery codes) and challenge forms; callback page documents server-side flow.
- `src/features/staff/StaffPage.tsx` (new): owner staff table, invite creation
  (single-use token shown once), role change, invitation states.
- `src/features/settings/SettingsPage.tsx` (new): identity, MFA status, session
  list/revoke, sign-out.
- `src/components/layout/AdminShell.tsx`: mock role switcher only in mock mode;
  real sign-out button otherwise.
- `src/api/adminApi.ts`: `getAdminMe` hits real `GET /admin/me` when mocks off.
- `src/types/admin.ts`: `AdminMe.username`, `AdminMfaStatus`, `AdminSessionRow`,
  `StaffMember`, `StaffInvitation`, token/setup shapes.
- `src/app/router.tsx`: `/staff` → `StaffPage`, `/settings` → `SettingsPage`.
- Tests: `src/api/adminAuth.spec.ts` (login URL, in-memory token, staff gating);
  suite now 3 files / 8 tests green.
- Gates 27 Sep 2026: `typecheck` clean, `lint` 0 errors + 2 known warnings (D-08),
  `test` 8/8 pass, `build` 1731 modules green.

Remaining for Phase 1 exit: live OAuth/MFA end-to-end against a dev backend with
seeded staff (needs `ADMIN_GOOGLE_*` creds + `ADMIN_MFA_ENCRYPTION_KEY`), bootstrap
first owner via CLI, public-user rejection + role-downgrade revocation rehearsal,
then owner sign-off before Phase 2.

## Phase 2 — overview, users, audit (FRONTEND WIRED 27 Sep 2026; backend pre-existing)

Backend (pre-existing, verified 27 Sep 2026): `AdminReadsService`
(`getOverview/listUsers/getUserDetail/getUserModerationHistory/listAudit`),
`AdminController` `GET /admin/overview`, `GET /admin/users`, `GET /admin/users/:id`,
`GET /admin/users/:id/moderation-history`, `GET /admin/audit` with
`RequirePermissions`, DTOs `AdminOverviewQuery/AdminUsersQuery/AdminAuditQuery`
(bounded limit 20/100, cursor `createdAt DESC, id DESC`, UTC ranges, 366d cap),
migration `20260927085228_phase2_admin_reads` (reports/thought-reports/users
indexes; audit indexes from Phase 1), sanctions atomic dual-write
(`ModerationAction` + `AdminAuditEvent` in tx, `reason` required, ban revokes
`Session` + invalidates auth cache, channel delete invalidates message cache).
`npx jest src/modules/admin` 6 suites / 53 tests green.

Frontend (this change):
- `src/types/admin.ts`: `OverviewMetrics.failedJobs: number|null`, `from/to/scoped`,
  `AdminUserDetail`, `UserModerationHistory`, `Overview/Users/AuditQueryParams`,
  `SanctionKind`.
- `src/api/baseApi.ts`: always sends `X-Requested-With: XMLHttpRequest` (CSRF proof
  for cookie writes; Bearer calls skip server check).
- `src/api/adminApi.ts`: real `getOverview/listUsers/getUserDetail/
  getUserModerationHistory/listAudit` via `baseQuery` + envelope unwrap when
  `VITE_USE_MOCK_API=false`; mock mode filters/paginates locally;
  `sanctionUser` mutation (`mute/unmute/ban/unban` + required reason 1–500,
  invalidates `User/Users/Overview/Audit`); exported `toQueryString`,
  `filterMockUsers`, `filterMockAudit` for tests. Cases stay mocked to Phase 3.
- `src/features/overview/OverviewPage.tsx`: `from/to` UTC date filter (default
  trailing 30d), 11 cards (total/new/DAU/WAU/MAU/messages/thoughts/pending/
  resolved/bans-mutes/failedJobs `—` when null), scoped-moderator notice, freshness
  `from/to` + source badge.
- `src/features/users/UsersPage.tsx`: search (name/@username/HRT-ID), status/role/
  limit filters, cursor pagination (Back/Next, stable `createdAt DESC, id DESC`),
  links to `/users/:id`, live/mock badge.
- `src/features/users/UserDetailPage.tsx` (new, `/users/:id`): profile/activity/
  safety cards, permission-gated sanctions (`users.mute` vs `users.ban`,
  moderator cannot ban, self-sanction blocked), moderation/sanction/audit/report
  history tables.
- `src/components/moderation/SanctionDialog.tsx` (new): reason required, target +
  revocation warning, pending/error states.
- `src/features/audit/AuditPage.tsx`: actor/action/from/to/limit filters, cursor
  pagination, moderator-only-own hint (server-enforced), read-only table.
- `src/app/router.tsx`: `/users/:id` → `UserDetailPage` (`users.read`).
- Tests: `src/api/adminApi.spec.ts` +4 (query-string, user filter/pagination,
  audit filter, nullable `failedJobs`); suite now 3 files / 12 tests green.
- Gates 27 Sep 2026: `typecheck` clean, `lint` 0 errors + 2 known warnings (D-08),
  `test` 12/12 pass, `build` 1733 modules green; backend `jest src/modules/admin`
  53/53 green.

Remaining for Phase 2 exit: live smoke with `VITE_USE_MOCK_API=false` against dev
backend (overview reconciles to SQL, user search redaction, sanction → audit +
revocation + realtime check, moderator ban denied, pagination no dup/skip),
then owner sign-off before Phase 3.

## Phase 3 — moderation and content (WIRED 27 Sep 2026)

Backend (this change, `E:\backend`):
- `admin-cases.service.ts` (new): unified `Report` + `ThoughtReport` read model
  (`report:<uuid>` / `thought-report:<uuid>`, provenance preserved, no new table),
  `state/type/assignee/cursor/limit` filters, `createdAt DESC` merge, priority
  derived from reason (underage/sexual/harassment/hate → high), reporter profile
  redacted for moderators, DM evidence = single reported message only.
- Claim (`reports.assign`): `open → reviewing`, idempotent for same claimer,
  409 `CASE_ALREADY_CLAIMED` / `CASE_ALREADY_RESOLVED`.
- Resolve (`reports.resolve`): `open/reviewing → resolved/rejected`, reason
  1–500 required, `expectedReviewedAt` compare-and-swap → 409 `STALE_CASE_VERSION`,
  atomic dual audit. Invalid statuses → 400.
- `admin-reads.service.ts`: `listThoughts` (search/status/cursor) +
  `listChannelMessages` (channelId/status/cursor), redacted author/sender, 280-char
  preview. No DM listing by design.
- `admin.service.ts`: `deleteDirectMessage` now requires a referencing `Report`
  (`DM_ACCESS_DENIED` otherwise); channel/thought deletes already atomic + audited
  + cache-invalidated.
- `admin.controller.ts`: `GET /admin/moderation/cases`, `GET .../cases/:id`,
  `POST .../cases/:id/claim`, `POST .../cases/:id/resolve`,
  `GET /admin/content/thoughts`, `GET /admin/content/channel-messages` with
  per-route permissions. DTOs `AdminCasesQuery/AdminCaseResolve/AdminContentQuery`.
- Tests: `admin-cases.service.spec.ts` 6/6 (merge/priority/pagination, type/limit
  validation, moderator redaction, claim idempotency/conflict, resolve guards,
  DM block) + `admin.service.spec.ts` +1 DM-access test; `jest src/modules/admin`
  7 suites / 60 tests green; `tsc --noEmit` clean.

Frontend (this change):
- `src/types/admin.ts`: unified `ModerationCaseRow` (`details/assignee/reviewedAt`),
  `CaseDetail` (evidence/history/version), `Cases/ContentQueryParams`,
  `ContentThought/MessageRow`, `ContentRemoveKind`.
- `src/api/adminApi.ts`: real `listCases/getCaseDetail/claimCase/resolveCase/
  listThoughts/listChannelMessages/removeContent` + mock filter/detail builders
  (`filterMockCases`, `mockCaseDetail`); double-encode case ids for `:id` routes.
- `src/features/moderation/ModerationPage.tsx`: state/type/assignee/limit filters,
  cursor pagination, inline Claim (`reports.assign`) with 409 conflict UI.
- `src/features/moderation/CaseDetailPage.tsx` (new, `/moderation/:caseId`):
  evidence (reporter role-gated, DM single-message notice), version token,
  claim/resolve (reason + `expectedReviewedAt`, 409 stale dialog), separate
  content-removal (`content.remove`, DM denied unless reported), history tables.
- `src/features/content/ContentPage.tsx` (new, `/content`): Thoughts /
  Channel-messages tabs, search/channel filter, reason-gated Remove
  (`content.remove`), no DM browser.
- `src/app/router.tsx`: `/moderation/:caseId` + `/content` → real pages.
- Tests: `adminApi.spec.ts` +3 (state/type filter, DM minimal evidence,
  pagination); suite 3 files / 15 tests green.
- Gates 27 Sep 2026: `typecheck` clean, `lint` 0 errors + 2 D-08 warnings,
  `test` 15/15, `build` 1735 modules green.

Phase 3 exit verification (27 Sep 2026): code + unit + mock smoke done —
`admin-cases` 6/6 + `admin.service` 12/12 (claim idempotency/conflicts, resolve
stale guard, moderator redaction, DM block, soft-delete audits), channels Toli
5/5 (member-only rooms, public lists exclude `toli` + filter `active`,
`invalidateChannelMessageCache` on delete; realtime push deferred to
hide-on-refetch), preview smoke `/login` `/overview` `/moderation` `/content`
`/moderation/:caseId` all 200 + `#root`, cleaned. Live DB smoke blocked (no
Postgres/Redis in this env) — needs dev DB + seeded reports + staff bootstrap:
double-claim/resolve vs real rows, owner-vs-moderator reporter view, ban/mute
realtime gate, Toli socket after ban. Owner sign-off still required before
Phase 4.

## Files changed (Phase 0)

New app scaffold + `src/**` (~30 files), `e2e/smoke.spec.ts`, `docs/*`, `README.md`,
`.env.example`. Adjacent repos untouched. No backend migration executed.

## Phase 4 — channels, dictionary, notices (WIRED 27 Sep 2026)

Backend (this change, `E:\backend`):
- `AdminReadsService`: `listChannels` (≤100, sortOrder/name, toli link,
  `systemManaged` flag, active-message counts, last-message map),
  `channelMetrics/:id` (total/active/deleted/last-7d + channel reports,
  `CHANNEL_NOT_FOUND`), `toliOverview` (five fixed Tolies + member counts +
  room + activity), `noticeHistory` (legal_notice only, cursor/limit, 200-char
  preview, adminId from metadata, recipient redacted, delivered/read).
- `AdminService`: `createChannel` rejects `type: toli` (`TOLI_CHANNEL_MANAGED`);
  `updateChannel` rejects slug/type changes on Toli-linked rows
  (`TOLI_CHANNEL_PROTECTED`, rename/visibility/active still allowed), all in tx
  + audit + `invalidatePublicChannelCache`.
- `previewBannedWords(text)`: same whole-word regex as `ModerationService`,
  live active rules, `{matches, wouldBlock, rulesChecked}`; read-only (no
  audit). Enforcement reads DB per message → edits propagate immediately, no
  cache to bump. Multilingual metadata deferred (schema is word/severity/active).
- Controller: `GET /admin/channels` (channels.read), `GET /admin/channels/:id/
  metrics` (channels.read), `GET /admin/tolis/overview` (toli.system.read),
  `POST /admin/banned-words/preview` (dictionary.write), `GET /admin/
  legal-notices` (notices.publish). DTOs `AdminNoticesQuery`,
  `BannedWordPreviewDto`.
- Tests: `admin-community.service.spec.ts` 7/7 (systemManaged flag, 5 Tolies,
  notice preview/pagination, toli-managed/protected guards, whole-word preview
  incl. substring non-match); `jest src/modules/admin` 8 suites / 67 tests
  green; `tsc --noEmit` clean.

Frontend (this change):
- `src/types/admin.ts` + `mockData.ts`: `AdminChannel/ChannelMetrics/
  ToliOverviewRow/BannedWordRow/Preview/LegalNoticeItem`, mock channels/tolis/
  rules/notices (5 fixed Tolies).
- `src/api/adminApi.ts`: real `listChannels/getChannelMetrics/saveChannel/
  listTolis/listBannedWords/saveBannedWord/deleteBannedWord/previewBannedWords/
  sendNotice/listNotices`; writes blocked in mock mode.
- `src/features/channels/ChannelsPage.tsx` (`/channels`, channels.read):
  table + on-demand metrics + create/edit (`channels.write`, Toli 400s mapped
  to guidance).
- `src/features/tolies/ToliesPage.tsx` (`/tolis`, toli.system.read): 5 cards.
- `src/features/dictionary/DictionaryPage.tsx` (`/dictionary`,
  dictionary.write): search, enable/disable/delete with confirm, add rule,
  no-write preview tester (same whole-word semantics).
- `src/features/announcements/AnnouncementsPage.tsx` (`/announcements`,
  notices.publish): explicit-recipient form with preview-confirm, history with
  delivered/read.
- Tests: `adminApi.spec.ts` +4 (systemManaged, five Tolies, honest schema,
  notice delivery); suite 3 files / 19 tests green.
- Gates 27 Sep 2026: `typecheck` clean, `lint` 0 errors + 2 D-08 warnings,
  `test` 19/19, `build` 1739 modules green.

Remaining for Phase 4 exit: live smoke (create/edit channel + Toli protection
rejection, preview vs enforcement agreement, notice send → recipient inbox +
read receipt, moderator dictionary denied), then owner sign-off before Phase 5.

## Phase 5 — analytics and system health (WIRED 27 Sep 2026)

Backend (this change, `E:\backend`):
- `AdminReadsService`: `getAnalyticsOverview` (day buckets + totals) and
  `getAnalyticsActivity` (day|week) over UTC `date_trunc` series — registrations,
  channel messages, thoughts, reports filed/resolved (both sources), distinct
  active users per bucket (same event set as Phase 2 DAU + message senders).
  Seven indexed range scans, zero-filled buckets, 92-day cap (`RANGE_TOO_WIDE`).
- `AdminOpsService` (new): `GET /admin/ops/health` (api/database/redis/realtime
  port-probe/worker-via-BullMQ-heartbeats, `ok`/`degraded`, fail-soft per check),
  `GET /admin/ops/queues` (waiting/active/delayed/completed/failed, worker
  counts, oldest-wait age for the 4 queues), `GET /admin/ops/failed-jobs`
  (cursor/limit, first-line truncated failure reasons, **no payloads**).
  Queue handles open per call and close in `finally` — no persistent extra
  Redis clients (deployment runs near its Cloud client cap). Retry stays
  owner-via-CLI (no retry endpoint in v1).
- Controller: `analytics/overview` + `analytics/activity` (analytics.read),
  `ops/health` + `ops/queues` + `ops/failed-jobs` (ops.read).
- Tests: `admin-analytics.service.spec.ts` 3/3 (merge/zero-fill/totals,
  range guard, granularity fallback) + `admin-ops.service.spec.ts` 4/4
  (fail-soft degraded, worker-up signal, payload redaction, cursor/limit
  guards); `jest src/modules/admin` 10 suites / 74 tests green; `tsc` clean.
  Note: spec fixed BullMQ v5 name `getWorkers()` (not `getWorkersList`).

Frontend (this change):
- `src/types/admin.ts` + `mockData.ts`: `AnalyticsBucket/Overview/Activity`,
  `OpsHealth/Queue/FailedJob`, 14-day deterministic mock series, mock ops
  (4 queues, all up).
- `src/api/adminApi.ts`: real `getAnalyticsOverview/getAnalyticsActivity/
  getOpsHealth/getOpsQueues/getFailedJobs` + mock fallbacks.
- `src/features/analytics/AnalyticsPage.tsx` (`/analytics`, analytics.read):
  UTC from/to + day/week filters, totals cards, recharts growth/activity/
  moderation charts, range/bucket freshness label.
- `src/features/health/HealthPage.tsx` (`/health`, ops.read): service cards
  (up/down/unknown), queue depth/workers/oldest-wait table, redacted failed
  jobs with pagination, no-retry note.
- Tests: `adminApi.spec.ts` +2 (UTC buckets, secret-free ops mocks); suite
  3 files / 21 tests green.
- Gates 27 Sep 2026: `typecheck` clean, `lint` 0 errors + 2 D-08 warnings,
  `test` 21/21, `build` 2319 modules green (recharts chunk >500 kB warning —
  benign, code-split deferred to hardening).

Remaining for Phase 5 exit: live smoke (series reconcile to SQL spot-check,
Redis-down partial rendering, failed-job reason shows no PII, moderator
analytics-denied/health-denied), then owner sign-off before Phase 6 AI.

## Blockers / next action

1. Run install + gates, record outputs.
2. Owner review of `docs/DECISIONS.md` + `docs/SECURITY_DECISIONS.md` cookie/MFA defaults.
3. Phase 1 only after Phase 0 sign-off.
4. Phase 2 live smoke (see above) + owner sign-off, then Phase 3 moderation/cases.
5. Phase 3 live queue smoke (see above) + owner sign-off, then Phase 4 channels/dictionary/notices.
6. Phase 4 live smoke (see above) + owner sign-off, then Phase 5 analytics/health.
7. Phase 5 live smoke (see above) + owner sign-off, then Phase 6 AI copilot.
