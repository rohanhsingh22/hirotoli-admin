# Runbook — HiRotoli Admin Console

Environments: local / staging / production with distinct secrets, OAuth allowlists,
domains, AI keys, Redis prefixes and databases. Never connect local admin to prod writes.

## Deploy (admin web)

1. Build: `npm run build` (runs typecheck). Static hosting with HTTPS + SPA fallback.
2. Env: `VITE_API_BASE_URL`, `VITE_ADMIN_APP_URL`, `VITE_ENV_LABEL`,
   optional `VITE_SENTRY_DSN`; flags `VITE_USE_MOCK_API=false`, `VITE_AI_COPILOT_ENABLED=false`
   for launch unless AI is approved.
3. Separate admin CSP; restricted previews; backend API/realtime/worker deploy separately.

## Backend configuration for admin login

Deploy the matching NestJS admin auth changes before deploying this frontend. Set `ADMIN_APP_BASE_URL` to the HTTPS admin origin and include it in `CORS_ORIGINS`. Register the exact HTTPS `ADMIN_GOOGLE_CALLBACK_URL` in Google Cloud. It must end in `/admin/auth/callback/google` on the API host. Use admin and API domains on the same site so the admin refresh and pending MFA cookies can accompany API calls. Configure the production MFA encryption key in the backend secret manager, then apply reviewed Prisma migrations.

Stage with separate data. Exercise existing staff sign-in, first-time invitation acceptance, wrong-account denial, MFA recovery, session restoration, owner-only actions, and moderator access before promoting the release.

## Bootstrap owner (Phase 1+)

`admin:bootstrap-owner --user-id <UUID>` on backend with operator access, confirmation,
transaction and audit. Then owner invites staff (single-use, short-lived, MFA before the first admin session).

## Incident response

- Suspected compromise: revoke all staff sessions (Phase 1 API), rotate secrets, invalidate
  authz caches across instances, force reauth, review `AdminAuditEvent`, preserve evidence.
- Broken deploy: rollback static build; disable new admin routes/AI via flags.
- AI overspend/outage: `VITE_AI_COPILOT_ENABLED=false` + provider key rotation; manual
  moderation continues (AI never blocks it).
- DB migration failure: restore pre-migration backup per `docs/DB_MIGRATIONS.md`; do not
  retry blindly against prod.

## Recovery contacts / links

TBD: on-call, staging URLs, secret-manager paths, dashboard links. Fill before launch.

## Manual owner controls for the current app

The user detail page includes Home membership and visit settings, pending offers, and voice provider configuration. Owners can remove a participant from the Home they reviewed. Realtime and voice cleanup use the standard membership removal workflow. The last participant leaving may close the Home.

The Gifts and rewards section shows Event Coin balance and the latest 25 rows per history for coin transactions, gifts and cosmetic acquisitions. Admins can inspect the history. Owners can grant up to 1,000 coins per request or grant a catalog item to an active regular user. Grant requests carry an audit reason and a request ID. Staff can also revoke a user's active admin sessions from Staff & Permissions. Notice history has next and previous controls.

System Health includes the Home offer worker queue. Owners can retry failed session cleanup and Home offer expiration jobs with an audit reason. Raw failure text and job payloads stay in restricted worker logs. The manual controls depend on the matching NestJS backend release.

### Staging checks before production

- Accept a staff invite with its intended Google identity, finish MFA, reload, and verify session restoration and revocation.
- Verify owner, admin, and moderator permissions on Home support, economy history, reward grants, and retry actions.
- Use staging fixtures to grant a reward, submit the same request ID again, and reconcile the wallet and audit records.
- Remove a participant from a staging Home and verify the membership, realtime update, and voice disconnect.
- Verify redacted worker failures and retry an eligible staging cleanup job.
- Check the deployment URL, API CORS and OAuth callback, migrations, backup/rollback, and monitoring before promoting the build.
