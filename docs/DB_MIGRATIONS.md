# DB Migrations — HiRotoli Admin Console

Phase 0: planning only. No migration executed. All changes land in `E:\backend\prisma`
with additive, reversible-in-development migrations, staging rehearsal, backup and rollback.

## Plan (Phase 1 → 2, order matters)

1. `UserRole.owner` OR separate `AdminGrant` (decision in `docs/DECISIONS.md`).
   Preserve `user/moderator/admin`; keep client compatibility.
2. `AdminSession` (userId, tokenHash/session ref, createdAt, expiresAt, lastSeenAt,
   revokedAt, mfaAt, device metadata). Index `(userId, revokedAt, expiresAt)`.
3. `AdminMfaCredential` (userId, type, encrypted secret / WebAuthn key, enabledAt,
   lastUsedAt). Encrypt at rest; never expose raw credential.
4. `AdminRecoveryCode` (userId, codeHash, usedAt). Single-use.
5. `AdminInvitation` (identity binding, role, tokenHash, invitedBy, expiresAt,
   acceptedAt, revokedAt).
6. `AdminAuditEvent` (actorId, actorRole, action, targetType/Id, reason, redacted
   before/after JSON, requestId, idempotencyKey, createdAt). Append-only app perms.
   Indexes `(createdAt DESC)`, `(actorId, createdAt)`, `(targetType, targetId)`.
7. Optional `ModerationCase` / `ModerationEvidence` normalization (Phase 3) without
   deleting `Report` / `ThoughtReport`.
8. Optional `Announcement` + `AnnouncementDelivery` only if multi-recipient approved.
9. `AiInteraction` / `AiProposal` (Phase 6), `AdminMetricDaily` only after measuring.

Also add: reports `(status, createdAt DESC)`; cases `(state, priority, createdAt)`;
users `(status, createdAt)` + search strategy; AI `(actorId, createdAt)`.

## Safety rules

- Map relations + history first; rehearse rollback + prod backup; audit write in same
  transaction as action where feasible; restrict direct UPDATE/DELETE on audit;
  document retention + secure backup. Production rollout behind flags with
  disable-new-admin-routes kill switch.
