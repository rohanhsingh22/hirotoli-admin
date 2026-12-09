# Decision Log — HiRotoli Admin Console

Code wins for baseline facts; master plan wins for requirements. Owner approval needed
for irreversible/security-sensitive choices.

## D-01: Adjacent repo locations (recorded)

- Plan assumed `social-web-app-frontend/` + `social-web-app-backend/`.
  Local workspace uses `E:\frontend` and `E:\backend`. No `hirotoli-admin/` nesting —
  `E:\admin-frontend` IS the new app root (contains `doc/` + scaffold).
- No Git SHAs available: neither adjacent folder is a git checkout. Re-verify when
  real remotes land.

## D-02: Port discrepancy (needs owner note)

- Plan §2.2: social `5173`, admin `5174`. Audited `E:\frontend\vite.config.ts` uses port
  3000 and backend `.env.example` uses `PORT=3000`, `CORS_ORIGINS=http://localhost:3000`,
  `FRONTEND_BASE_URL=http://localhost:3000`. Admin stays on 5174; social/backend port
  collision must be resolved in Phase 1 env design.

## D-03: Data layer choice (Phase 0 default)

- Social frontend uses RTK Query (`baseApi`) AND TanStack Query. Admin uses RTK Query only
  (per plan §6.1) to keep cache tags/invalidation single-sourced. Revisit only if a
  feature needs TanStack-specific behavior.

## D-04: Forms/charts (deferred)

- No React Hook Form + Zod and no Recharts usage in Phase 0 (Recharts installed for
  Phase 2/5 charts). Avoids unused deps while keeping install surface stable.

## D-05: Owner representation (DECIDED, Phase 1)

- `UserRole` is referenced in exactly 2 backend files (`auth.types.ts`, `admin.guard.ts`);
  social frontend types role as `"user" | "moderator" | "admin"` for display only (non-user
  badge) — an extra value is display-safe. Decision: (a) `UserRole.owner` enum value.
  Alternative (b) separate `AdminGrant` table rejected: join on every auth check for no
  current need. Migration uses transactional enum-swap DDL (new type + USING cast).

## D-09: Admin session tokens (DECIDED, Phase 1)

- Separate `AdminSession` table + JWT with `aud: hirotoli-admin` (10m TTL). Social tokens
  (aud `hirotoli-client`, `Session` table) are rejected on admin routes by audience AND
  by mandatory `AdminSession` DB lookup (revoked/expiry/idle/MFA/role-staleness checks).
  Role demotion to non-staff revokes all admin sessions; token/DB role mismatch → 403.

## D-06: Admin cookie origin (DECIDED, Phase 1)

- Existing API host issues separate host-only cookies (no `Domain` attribute):
  `admin_refresh_token` (absolute-TTL maxAge, `Path=/`) and `admin_mfa_pending`
  (10 min, `Path=/admin/auth`). `SameSite=Lax, Secure` in production — sufficient because
  localhost ports and `admin.`/`api.` subdomains are same-site. Access token in body,
  in-memory only. Cookie-authenticated POSTs additionally require allowlisted `Origin`
  or `X-Requested-With: XMLHttpRequest` (CSRF). CORS allowlist must include the admin
  origin (local `.env` currently only lists `:3000` — operator action required).
  Dedicated BFF deferred; no privileged cookie shipped in Phase 0.

## D-08: Lint strictness (decided, Phase 0)

- `eslint . --max-warnings=0` failed on 2 `react-refresh/only-export-components` warnings
  inherent to the shadcn-style `buttonVariants` export and colocated context hook —
  the same pattern the audited social frontend ships (its script is plain `eslint .`).
  Decision: admin `lint` script = `eslint .` (exit 0, warnings visible). Revisit
  `allowConstantExport`-style suppression only if CI needs zero-warning output.

## D-07: MFA launch (DECIDED, Phase 1)

- TOTP (RFC 6238, SHA1, 30s, 6-digit, ±1 window, per-credential step replay protection)
  + 8 single-use argon2-hashed recovery codes. Implemented dependency-free on
  `node:crypto`; secrets AES-256-GCM encrypted (`ADMIN_MFA_ENCRYPTION_KEY`, ephemeral
  dev fallback with boot warning, fail-closed in production). WebAuthn deferred to keep
  Phase 1 shippable without extra deps or device-matrix QA.

## D-10: Phase 1 backend pre-existed (recorded 27 Sep 2026)

- Live `E:\backend` already contained the full Phase 1 auth surface (service,
  controller, guards, TOTP, audit, `bootstrap-owner` CLI, migration
  `20260927000000_phase1_admin_auth`, `AdminActionDto.reason` required, admin
  `.env.example` keys, 34 auth tests green) — beyond the Phase 0 static baseline
  which recorded “no owner / no MFA / blanket guard”. Code won: backend marked
  complete without re-implementation. Frontend Phase 1 (this change) wires login,
  MFA setup/challenge, `/admin/me`, sessions, staff/invites and settings to those
  contracts; mock preview remains only under `VITE_USE_MOCK_API=true`.
  Live OAuth/MFA end-to-end still needs dev credentials + seeded staff + owner rehearsal.

## D-11: Phase 2 backend pre-existed, frontend wired (recorded 27 Sep 2026)

- Live `E:\backend` already contained Phase 2 reads (`AdminReadsService`,
  `AdminController` overview/users/detail/history/audit, DTOs with bounded
  limits/cursor/UTC validation, migration `20260927085228_phase2_admin_reads`,
  8 reads tests + service atomic-audit tests, 53 admin tests green). Code won:
  no re-implementation. Frontend Phase 2 wires those contracts with
  `from/to/search/status/role/cursor/limit` filters, cursor pagination
  (`createdAt DESC, id DESC`), `failedJobs: null → "—"`, moderator `scoped` notice,
  reason-required sanction dialog (`mute/unmute/ban/unban`, `users.mute` vs
  `users.ban` gating, self-sanction blocked), and mock-mode local filtering.
  `OverviewMetrics.failedJobs` widened to `number|null`; `baseApi` always sends
  `X-Requested-With` for cookie-write CSRF proof. Live smoke still pending.

## D-12: Phase 3 unified inbox without new table (decided 27 Sep 2026)

- No `ModerationCase` table: inbox merges `Report` + `ThoughtReport` in
  `AdminCasesService` with `report:<uuid>` / `thought-report:<uuid>` ids,
  preserving legacy records. Assignment reuses `reviewedBy`; concurrency uses
  `status` + `reviewedAt` (±1s) with 409 `CASE_ALREADY_CLAIMED`,
  `CASE_ALREADY_RESOLVED`, `STALE_CASE_VERSION`. Claim idempotent for same
  claimer (retry-safe).
- Reporter PII: lists carry `reporterId` only; detail returns profile only to
  owner/admin, id-only to moderators. DMs: no list endpoint; detail/removal
  expose only the single reported message; `deleteDirectMessage` and
  `assertReportedDirectMessage` reject unreported DMs (`DM_ACCESS_DENIED`).
- Removal is separate from resolve, each with its own reason + audit +
  cache invalidation (channel messages via `ChannelsService`).
- Frontend double-encodes case ids (`encodeURIComponent` twice) because `:id`
  contains a colon; backend `decodeURIComponent`s once per layer.

## D-13: Phase 4 community safety rails (decided 27 Sep 2026)

- Channels: `GET /admin/channels` (≤100, no cursor — room count is small) +
  `:id/metrics` + `GET /admin/tolis/overview` (exactly five). Creation with
  `type: toli` rejected (`TOLI_CHANNEL_MANAGED`); slug/type edits on Toli-linked
  rows rejected (`TOLI_CHANNEL_PROTECTED`) — rename/visibility/active allowed.
  All writes audit + `invalidatePublicChannelCache` (local; cross-instance via
  TTL, same as existing channel writes).
- Dictionary: no cache layer exists (per-message DB read), so no invalidation
  to wire; `POST /admin/banned-words/preview` reuses enforcement regex for
  no-write testing. Multilingual/category/regex extensions explicitly deferred —
  UI states whole-word-only honestly. Never auto-ban on ambiguous hits.
- Notices: v1 = existing single-recipient `POST` + new `GET` history over
  `Notification(type: legal_notice)` with recipient redaction + read receipts.
  Bulk fanout/scheduling deferred until approved (would need audience snapshot,
  idempotency, throttling per Master Plan §8.6).

## D-14: Phase 5 telemetry without new infra (decided 27 Sep 2026)

- Analytics are Postgres `date_trunc` series (7 indexed range scans, 92-day cap,
  zero-filled buckets) — no `AdminMetricDaily` rollups, no vector DB, no event
  pipeline. DAU buckets reuse the Phase 2 qualifying set + message senders;
  weeks start Monday (matches `date_trunc('week')`).
- Ops opens BullMQ `Queue` handles per request and closes in `finally` — zero
  persistent extra Redis clients (Cloud cap already bitten once). Health is
  fail-soft per check (`down`/`unknown`, never 500). Failed jobs return
  first-line truncated reasons only; `data` payloads never leave Redis.
- Worker liveness derives from BullMQ worker heartbeats; realtime from a
  2.5s port probe (WS-only app has no `/health`). Retry stays CLI-only in v1.
- Recharts stays in the main chunk for v1 (500 kB warning accepted); code
  splitting is Phase 7 hardening.
