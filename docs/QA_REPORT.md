# QA Report — HiRotoli Admin Console

Phase 0 verification outputs. Updated after every gate run. No “production ready”
without recorded command output.

## Runs (27 Sep 2026, Node v22.14.0, npm 10.5.2, `E:\admin-frontend`)

- [x] `npm install` — added 427 packages, 0 vulnerabilities. Notes: `recharts@2.15.4`
  deprecated (1.x/2.x inactive, suggests v3; revisit before Phase 5 charts),
  `eslint@9.39.5` unsupported-version notice.
- [x] `npm run lint` — exit 0, 0 errors, 2 warnings (`react-refresh/only-export-components`
  in `AdminAuthContext.tsx` + `button.tsx`; same shadcn-style pattern as social frontend.
  Lint script aligned to frontend convention `eslint .` — see `docs/DECISIONS.md` D-08).
- [x] `npm run typecheck` — exit 0. One fix during gate: RTK Query 2.11 hook exposes
  `fulfilledTimeStamp`, not `dataUpdatedAt` (`OverviewPage.tsx`).
- [x] `npm run test` — Vitest v5.0.2, 2 files / 5 tests passed (permissions matrix + mock contract).
- [x] `npm run build` — exit 0, `tsc --noEmit && vite build`, 1727 modules, dist in ~3–7s
  (`index.html` 0.53 kB, CSS ~22 kB, JS ~398 kB / 127 kB gzip). LightningCSS notes about
  `@tailwind`/`@custom-variant`/`@theme` at-rules are benign (Tailwind v4 output verified
  present: theme tokens, `page-container`, `page-header-*` in bundle).
- [x] Preview smoke — `vite preview --port 5174`, `GET /login` → HTTP 200, `#root` + title
  present. Job cleaned; no stray processes.
- [ ] `npx playwright test` — deferred: browsers not installed in this environment; run in CI
  or after `npx playwright install`. Spec exists at `e2e/smoke.spec.ts`.

## Runs (27 Sep 2026, Phase 0 close + Phase 1 frontend wiring)

- [x] `npm run typecheck` — exit 0 (new `adminAuth` client, extended `AdminMe`,
  Staff/Settings pages, real auth context).
- [x] `npm run lint` — exit 0, 0 errors, 2 warnings (same D-08 pair; transient
  `exhaustive-deps` disables added then removed, back to baseline).
- [x] `npm run test` — Vitest v5.0.2, 3 files / 8 tests passed (permissions matrix
  + mock contract + new `adminAuth.spec.ts`: Google entry URL, in-memory token,
  owner-only staff gating).
- [x] `npm run build` — exit 0, `tsc --noEmit && vite build`, 1731 modules
  (`index.html` 0.53 kB, CSS ~22.6 kB, JS ~411.6 kB / 129.9 kB gzip).
- [x] Backend `npx jest src/modules/admin/auth` (in `E:\backend`) — 4 suites /
  34 tests passed (permissions, guard, TOTP, auth service incl. OAuth denial,
  bootstrap-owner, MFA replay). Confirms pre-existing Phase 1 backend still green.

## Runs (27 Sep 2026, Phase 2 frontend wiring)

- [x] `npm run typecheck` — exit 0 (new overview/users/audit queries, user detail,
  sanction mutation, dialog + filter pages).
- [x] `npm run lint` — exit 0, 0 errors, 2 warnings (same D-08 pair).
- [x] `npm run test` — Vitest v5.0.2, 3 files / 12 tests passed (permissions matrix
  + mock contract + `adminAuth` + new Phase 2 query-string/filter/pagination tests).
- [x] `npm run build` — exit 0, `tsc --noEmit && vite build`, 1733 modules
  (`index.html` 0.53 kB, CSS ~24.2 kB, JS ~431 kB / 134 kB gzip).
- [x] Backend `npx jest src/modules/admin` (in `E:\backend`) — 6 suites /
  53 tests passed (auth 34 + reads 8 + service incl. atomic audit, revocation,
  cache invalidation). Confirms pre-existing Phase 2 backend still green.
- [ ] Live smoke with `VITE_USE_MOCK_API=false` — pending: needs dev backend +
  seeded staff + owner bootstrap; verify overview reconciles, user search redaction,
  sanction → audit/revocation, moderator ban denied, cursor pagination.
- [ ] `npx playwright test` — still deferred (no browsers); spec exists.

## Runs (27 Sep 2026, Phase 3 moderation + content)

- [x] `npm run typecheck` — exit 0 (unified cases, case detail, claim/resolve,
  thoughts/messages lists, removal mutation).
- [x] `npm run lint` — exit 0, 0 errors, 2 warnings (same D-08 pair).
- [x] `npm run test` — Vitest v5.0.2, 3 files / 15 tests passed (+3 Phase 3
  case filter/DM-evidence/pagination tests).
- [x] `npm run build` — exit 0, `tsc --noEmit && vite build`, 1735 modules
  (`index.html` 0.53 kB, CSS ~24.6 kB, JS ~454 kB / 138 kB gzip).
- [x] Backend `npx jest src/modules/admin` (in `E:\backend`) — 7 suites /
  60 tests passed (+6 cases service, +1 DM-access service test).
- [x] Backend `npx tsc --noEmit -p tsconfig.json` (in `E:\backend`) — exit 0.
- [x] Phase 3 exit verification (27 Sep 2026, no live DB in this env):
  - `npx jest src/modules/admin/admin-cases.service.spec.ts
    src/modules/admin/admin.service.spec.ts --verbose` — 18/18 pass: merge/
    priority/pagination, type/limit guards, moderator reporter redaction,
    claim idempotent-same/409-other/409-resolved, resolve status + stale-version
    409, DM block, soft-delete audits, unreported-DM denied.
  - `npx jest src/modules/channels/channels.service.spec.ts -t "Toli"` — 5/5
    pass: member-only Toli rooms, no cross-room leak. Public lists exclude
    `type: toli` and filter `status: active`, so soft-deletes hide on refetch;
    `deleteChannelMessage` bumps Redis generation (`invalidateChannelMessageCache`).
    Realtime push on delete not present — hide-on-refetch is Phase 3 behavior,
    push deferred (documented gap, not exit blocker).
  - Preview smoke (mock mode, `vite preview --port 5174`): `GET /login`,
    `/overview`, `/moderation`, `/content`, `/moderation/report%253Adummy` →
    all HTTP 200 with `#root`; job cleaned, no stray process.
  - Live DB smoke blocked: TCP 127.0.0.1:5432 refused, `redis-cli` absent —
    needs dev Postgres/Redis + seeded reports + staff bootstrap; checklist kept
    below for that env.
- [ ] Live DB queue smoke (needs dev backend): double-claim/double-resolve 409
  against real rows, stale-version dialog, owner-vs-moderator reporter view,
  unreported-DM denied, ban/mute realtime gate, Toli socket after ban.
- [ ] `npx playwright test` — still deferred (no browsers).

## Runs (27 Sep 2026, Phase 4 channels/dictionary/notices)

- [x] `npm run typecheck` — exit 0 (channels/tolis/dictionary/notices queries
  + mutations + 4 pages + router).
- [x] `npm run lint` — exit 0, 0 errors, 2 warnings (same D-08 pair).
- [x] `npm run test` — Vitest v5.0.2, 3 files / 19 tests passed (+4 Phase 4
  systemManaged/five-Tolies/honest-schema/notice-delivery tests).
- [x] `npm run build` — exit 0, `tsc --noEmit && vite build`, 1739 modules
  (`index.html` 0.53 kB, CSS ~24.8 kB, JS ~473 kB / 142 kB gzip).
- [x] Backend `npx jest src/modules/admin` (in `E:\backend`) — 8 suites /
  67 tests passed (+7 community: channels/tolis/notices reads, Toli guards,
  whole-word preview).
- [x] Backend `npx tsc --noEmit -p tsconfig.json` (in `E:\backend`) — exit 0.
- [ ] Live Phase 4 smoke (needs dev backend + owner): create/edit channel,
  Toli slug/type rejection, preview-vs-enforcement agreement, notice send →
  inbox + read receipt, moderator dictionary/channels denied.
- [ ] `npx playwright test` — still deferred (no browsers).

## Runs (27 Sep 2026, Phase 5 analytics + health)

- [x] `npm run typecheck` — exit 0 (analytics/activity/ops queries, recharts
  pages, router). One fix: `health.data` narrowing in status map.
- [x] `npm run lint` — exit 0, 0 errors, 2 warnings (same D-08 pair).
- [x] `npm run test` — Vitest v5.0.2, 3 files / 21 tests passed (+2 Phase 5
  UTC-bucket/secret-free-ops tests).
- [x] `npm run build` — exit 0, `tsc --noEmit && vite build`, 2319 modules
  (`index.html` 0.53 kB, CSS ~25 kB, JS ~863 kB / 246 kB gzip; >500 kB chunk
  warning from recharts — benign, split deferred).
- [x] Backend `npx jest src/modules/admin` (in `E:\backend`) — 10 suites /
  74 tests passed (+3 analytics, +4 ops). Fixes: `Set.add` (not `set`),
  BullMQ v5 `getWorkers()`.
- [x] Backend `npx tsc --noEmit -p tsconfig.json` (in `E:\backend`) — exit 0.
- [ ] Live Phase 5 smoke (needs dev backend + owner): series spot-check vs SQL,
  Redis-down partial states, failed-job PII scan, moderator denied both pages.
- [ ] `npx playwright test` — still deferred (no browsers).

## Known limitations (Phase 0)

- Mocked API only (`VITE_USE_MOCK_API=true`); no backend writes; no real auth/MFA.
- Preview role switcher is local-only and never creates a session.
- Metrics/charts use fixture values labelled `mock`; metric definitions land in Phase 2.
- Accessibility/mobile review: shell has skip link, focus rings, AA-oriented tokens,
  drawer + responsive tables; full keyboard/contrast/reduced-motion pass deferred to
  Phase 7 hardening.

## Known limitations (Phase 2)

- Overview shows aggregates only; trend charts await Phase 5 analytics endpoints.
- Moderation queue stays mocked (unified cases land in Phase 3); sanction writes are
  live but case claim/resolve are not.
- Mock mode blocks sanction writes (`MOCK_WRITE_BLOCKED`); set
  `VITE_USE_MOCK_API=false` for live sanctions.
- Live OAuth/MFA E2E + sanction revocation/realtime rehearsal still pending
  (needs dev credentials + seeded staff + owner bootstrap).

## Known limitations (Phase 3)

- No `ModerationCase` table (by design): unified inbox is a read model over
  legacy `Report`/`ThoughtReport`; assignment uses `reviewedBy`, version uses
  `reviewedAt` (±1s tolerance).
- Mock mode blocks claim/resolve/removal (`MOCK_WRITE_BLOCKED`); live writes need
  `VITE_USE_MOCK_API=false` + `reports.assign/resolve` + `content.remove`.
- Case ids are `report:<uuid>` / `thought-report:<uuid>` and must be
  double-encoded in `:id` routes.
- Live DB queue smoke still pending (this env has no Postgres/Redis; code +
  mock smoke done, see above). Realtime delete-push deferred to later phase.

## Known limitations (Phase 4)

- Dictionary is word/severity/active only — no language/category/regex modes;
  preview uses the same whole-word check as enforcement (substring never matches).
- Rule edits need no invalidation (enforcement reads live DB per message).
- Notices are single-recipient legal notices; bulk/scheduling deferred.
- Mock mode blocks channel/dictionary/notice writes; live writes need
  `channels.write` / `dictionary.write` / `notices.publish`.
- Live Phase 4 smoke still pending (see above).

## Known limitations (Phase 5)

- Series capped at 92 days; no `AdminMetricDaily` rollups (measured later only).
- Worker liveness = BullMQ heartbeats; realtime = port probe (no WS handshake).
- Failed-job retry stays owner-via-CLI; no retry button in v1.
- Recharts ships in the main chunk (>500 kB warning) — split deferred.
- Live Phase 5 smoke still pending (see above).
