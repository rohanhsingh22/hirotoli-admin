# Security Decisions — HiRotoli Admin Console

Status: Phase 0 proposals. Owner + security review required before Phase 1.
Code wins for baseline facts; this doc wins for approved requirements.

## 1. Baseline (audited 27 Sep 2026, `E:\backend` / `E:\frontend`)

- `AdminGuard` allows admin AND moderator on every `/admin/*` route. No per-route
  permission checks. Must be replaced route-by-route in Phase 1 (keep guard only as
  coarse gate meanwhile).
- Social auth: Google/Facebook OAuth, JWT access (in-memory on web) + `refresh_token`
  cookie sessions (`Session` rows), refresh rotation, `credentials: include`,
  `CORS_ORIGINS` allowlist, helmet, `ValidationPipe` whitelist.
- No `owner` role (`user/moderator/admin` only), no MFA, no isolated admin session,
  no granular permissions, no append-only audit (`ModerationAction` is a log, not a
  tamper-evident trail). `AdminActionDto.reason` optional.

## 2. Proposed session design (pending approval)

- Separate `HttpOnly Secure SameSite`-appropriate host-only admin session cookie;
  never share via `Domain=.hirotoli.com`. Prefer admin-specific API origin/BFF
  (`admin-api.hirotoli.com` concept) if cookie isolation on the existing host is awkward.
- Short-lived admin access token in memory only (5–10 min). Admin idle 30 min,
  absolute 8–12 h, recent-auth ≤5 min for high-impact actions. Server-enforced expiry,
  device/session list, single + all-session revocation. DB is authority; Redis is cache.
- CSRF defense + strict Origin checks on cookie-authenticated writes. No wildcard
  credentialed CORS. Document final cookie host, CORS allowlist and callback URLs
  before Phase 1 coding.
- Social JWTs never authorize admin routes; role demotion invalidates cached
  authorization across API/realtime instances (no stale JWT trust).

## 3. MFA & onboarding (pending approval)

- MFA mandatory: WebAuthn/passkey preferred, TOTP + single-use recovery codes fallback.
  Server-verified, rate-limited, replay-resistant. Enrollment on first privileged login.
- Owner: `admin:bootstrap-owner --user-id <UUID>` CLI, one-time, explicit operator access,
  transaction, confirmation, audit, env safeguards. No public bootstrap, no email
  auto-promotion, no hardcoded founder identity.
- Staff invites: single-use, short-lived, bound to verified identity; acceptance needs MFA.
  Elevation needs owner permission + fresh MFA + audit. No self-promotion; last owner
  cannot remove own last-owner grant.

## 4. Role matrix (client gating mirrors this; backend enforces)

Owner > Admin > Moderator per Master Plan §4. Key denials: moderator cannot ban/unban,
manage channels/Tolies/dictionary/notices/staff/ops; admin cannot manage staff or alter
protected Toli config beyond `L`; nobody browses unrelated private DMs.
Full matrix: `src/lib/permissions.ts` (+ route→permission map in `src/app/router.tsx`).

## 5. Data minimization & retention (to finalize with counsel)

- Mask provider email by default; no password/token display; reported-DM evidence only
  with minimum necessary context; no arbitrary export; bounded lists (20/100).
- Never store tokens, OAuth codes, MFA seeds, full private histories or provider keys
  in audit/AI logs. Redacted before/after JSON only.
- Retention limits for evidence, AI interactions, logs and metrics: TBD (Phase 1).
- Telemetry separated admin/public with header/body redaction; alert on repeated
  denied access and bulk reads.
