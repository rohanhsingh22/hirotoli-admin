import type {
  AdminMe,
  AdminUserRow,
  AuditRow,
  ModerationCaseRow,
  OverviewMetrics,
} from "@/types/admin";

// Phase 0 mock contract. Shapes follow docs/API_CONTRACTS.md §3.
// Replace with real backend reads in Phase 2+. Never treat as production data.

export const mockMe: AdminMe = {
  id: "00000000-0000-0000-0000-000000000001",
  displayName: "Admin Preview",
  username: "admin-preview",
  role: "owner",
  permissions: ["*"],
  mfaEnrolled: false,
  mfaVerifiedAt: null,
  sessionExpiresAt: new Date(Date.now() + 8 * 3600_000).toISOString(),
};

export const mockOverview: OverviewMetrics = {
  totalUsers: 12840,
  newUsers: 312,
  dau: 1840,
  wau: 5210,
  mau: 9320,
  publicMessages: 45210,
  thoughtsCreated: 8214,
  pendingReports: 37,
  casesResolved: 128,
  activeBans: 12,
  activeMutes: 25,
  failedJobs: 2,
  lastUpdatedAt: new Date().toISOString(),
  source: "mock",
};

export const mockUsers: AdminUserRow[] = [
  {
    id: "u-001",
    publicUserId: "HRT-0001",
    displayName: "Aarav Sharma",
    username: "aarav",
    role: "user",
    status: "active",
    toli: "Vector",
    createdAt: "2026-09-01T10:00:00.000Z",
  },
  {
    id: "u-002",
    publicUserId: "HRT-0002",
    displayName: "Meera Iyer",
    username: "meera",
    role: "moderator",
    status: "active",
    toli: "Wave",
    createdAt: "2026-08-20T10:00:00.000Z",
  },
  {
    id: "u-003",
    publicUserId: "HRT-0003",
    displayName: "Kabir Singh",
    username: "kabir",
    role: "user",
    status: "muted",
    toli: "Quantum",
    createdAt: "2026-07-11T10:00:00.000Z",
  },
];

export const mockCases: ModerationCaseRow[] = [
  {
    id: "thought-report:thought-001",
    sourceType: "thought",
    sourceId: "thought-001",
    reason: "harassment",
    details: "Targeted replies in Wave room",
    status: "open",
    priority: "high",
    reporterId: "u-002",
    assigneeId: null,
    createdAt: "2026-09-26T10:00:00.000Z",
    reviewedAt: null,
  },
  {
    id: "report:msg-101",
    sourceType: "channel_message",
    sourceId: "msg-101",
    reason: "spam",
    details: null,
    status: "reviewing",
    priority: "medium",
    reporterId: "u-001",
    assigneeId: "00000000-0000-0000-0000-000000000001",
    createdAt: "2026-09-25T10:00:00.000Z",
    reviewedAt: "2026-09-25T12:00:00.000Z",
  },
  {
    id: "report:dm-201",
    sourceType: "direct_message",
    sourceId: "dm-201",
    reason: "harassment",
    details: "Single reported DM only — no thread history",
    status: "open",
    priority: "high",
    reporterId: "u-003",
    assigneeId: null,
    createdAt: "2026-09-24T10:00:00.000Z",
    reviewedAt: null,
  },
];

export const mockThoughts = [
  {
    id: "thought-001",
    body: "Preview thought body (text-only).",
    status: "active",
    createdAt: "2026-09-26T09:00:00.000Z",
    authorId: "u-003",
    authorDisplayName: "Kabir Singh",
    authorUsername: "kabir",
  },
];

export const mockChannelMessages = [
  {
    id: "msg-101",
    channelId: "c-vector",
    channelSlug: "vector-general",
    channelName: "Vector General",
    senderId: "u-003",
    senderDisplayName: "Kabir Singh",
    body: "Preview channel message body.",
    status: "active",
    createdAt: "2026-09-25T09:00:00.000Z",
  },
];

export const mockChannels = [
  {
    id: "c-general",
    name: "General",
    slug: "general",
    type: "general",
    visibility: "public",
    isDefault: true,
    isActive: true,
    sortOrder: 0,
    toliId: null,
    toliName: null,
    systemManaged: false,
    activeMessages: 1200,
    lastMessageAt: "2026-09-26T10:00:00.000Z",
  },
  {
    id: "c-vector",
    name: "Vector Chat",
    slug: "toli-vector",
    type: "toli",
    visibility: "private",
    isDefault: false,
    isActive: true,
    sortOrder: 140,
    toliId: "t-vector",
    toliName: "Vector",
    systemManaged: true,
    activeMessages: 320,
    lastMessageAt: "2026-09-26T09:00:00.000Z",
  },
];

export const mockTolis = ["Vector", "Wave", "Quantum", "Orbit", "Flux"].map((name) => ({
  id: `t-${name.toLowerCase()}`,
  name,
  description: `${name} community`,
  motto: `${name} motto`,
  memberCount: 120,
  channel: { id: `c-${name.toLowerCase()}`, slug: `toli-${name.toLowerCase()}`, name: `${name} Chat`, isActive: true },
  activeMessages: 200,
  lastMessageAt: "2026-09-26T09:00:00.000Z",
}));

export const mockBannedWords = [
  { id: "bw-1", word: "spam", severity: "medium" as const, isActive: true, createdAt: "2026-09-01T10:00:00.000Z" },
  { id: "bw-2", word: "scam", severity: "high" as const, isActive: true, createdAt: "2026-09-02T10:00:00.000Z" },
];

export const mockNotices = [
  {
    id: "n-1",
    title: "Terms update",
    bodyPreview: "Please review the new terms…",
    adminId: "00000000-0000-0000-0000-000000000001",
    recipientId: "u-001",
    recipientDisplayName: "Aarav Sharma",
    deliveredAt: "2026-09-26T10:00:00.000Z",
    readAt: null,
  },
];

export const mockAnalyticsBuckets = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(Date.now() - (13 - i) * 86400_000).toISOString().slice(0, 10);
  return {
    bucket: d,
    registrations: 8 + ((i * 7) % 12),
    messages: 900 + ((i * 137) % 500),
    thoughts: 180 + ((i * 53) % 120),
    reportsCreated: (i * 3) % 5,
    reportsResolved: (i * 2) % 4,
    activeUsers: 1200 + ((i * 97) % 400),
  };
});

export const mockOpsHealth = {
  status: "ok" as const,
  timestamp: new Date().toISOString(),
  services: { api: "up" as const, database: "up" as const, redis: "up" as const, realtime: "up" as const, worker: "up" as const },
  queuesFailedJobs: 0,
};

export const mockOpsQueues = ["notifications", "thought-events", "session-cleanup", "message-cleanup"].map(
  (name) => ({
    name,
    counts: { waiting: 0, active: 0, delayed: 0, completed: 12, failed: 0 },
    workers: 1,
    oldestWaitingAgeMs: null,
  }),
);

export const mockAudit: AuditRow[] = [
  {
    id: "audit-001",
    actorId: "00000000-0000-0000-0000-000000000001",
    actorRole: "owner",
    action: "users.mute",
    targetType: "user",
    targetId: "u-003",
    reason: "Repeated spam after warning",
    createdAt: "2026-09-26T09:00:00.000Z",
  },
];
