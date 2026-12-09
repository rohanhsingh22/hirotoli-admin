import type { AdminRole } from "@/lib/permissions";

export interface AdminMe {
  id: string;
  displayName: string;
  username: string | null;
  role: AdminRole;
  permissions: string[];
  mfaEnrolled: boolean;
  mfaVerifiedAt: string | null;
  sessionExpiresAt: string | null;
}

export interface AdminMfaStatus {
  enrolled: boolean;
  lastUsedAt: string | null;
  recoveryCodesRemaining: number;
}

export interface AdminSessionRow {
  id: string;
  current: boolean;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
  revokedAt: string | null;
  mfaAt: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface StaffMember {
  id: string;
  publicUserId: string;
  displayName: string;
  username: string | null;
  role: string;
  status: string;
  mfaEnrolled: boolean;
  activeSessions: number;
  createdAt: string;
}

export interface StaffInvitation {
  id: string;
  userId: string;
  inviteeDisplayName: string;
  role: string;
  invitedBy: string;
  inviterDisplayName: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface MfaSetupResult {
  otpauthUri: string;
  secret: string;
  recoveryCodes: string[];
}

export interface AdminSessionTokens {
  accessToken: string;
  sessionId: string;
  expiresAt: string;
}

export interface ApiEnvelope<T> {
  data: T;
}

export interface ApiErrorShape {
  status: number;
  code: string;
  message: string;
  requestId?: string;
}

export interface OverviewMetrics {
  totalUsers: number;
  newUsers: number;
  dau: number;
  wau: number;
  mau: number;
  publicMessages: number;
  thoughtsCreated: number;
  pendingReports: number;
  casesResolved: number;
  activeBans: number;
  activeMutes: number;
  // Queue-depth instrumentation lands in Phase 5; backend returns null.
  // Null renders as "—", never as a fabricated zero.
  failedJobs: number | null;
  from?: string;
  to?: string;
  scoped?: boolean;
  lastUpdatedAt: string;
  source: "mock" | "api";
}

export interface AdminUserDetail {
  id: string;
  publicUserId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  toli: string | null;
  status: "active" | "muted" | "banned" | "deleted";
  role: string;
  createdAt: string;
  activity: {
    thoughts: number;
    channelMessages: number;
    directMessages: number;
  };
  safety: {
    openReports: number;
    sanctions: number;
  };
}

export interface ModerationActionRow {
  id: string;
  adminId: string;
  action: string;
  reason: string | null;
  createdAt: string;
}

export interface UserModerationHistory {
  moderationActions: ModerationActionRow[];
  auditEvents: AuditRow[];
  reports: Array<{
    id: string;
    reason: string | null;
    status: string;
    createdAt: string;
    reviewedAt: string | null;
  }>;
}

export interface OverviewQueryParams {
  from?: string;
  to?: string;
}

export interface UsersQueryParams {
  search?: string;
  status?: string;
  role?: string;
  cursor?: string;
  limit?: string;
}

export interface AuditQueryParams {
  actorId?: string;
  action?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: string;
}

export type SanctionKind = "mute" | "unmute" | "ban" | "unban";

export interface AdminUserRow {
  id: string;
  publicUserId: string;
  displayName: string;
  username: string;
  role: string;
  status: "active" | "muted" | "banned" | "deleted";
  toli: string | null;
  createdAt: string;
}

export interface ModerationCaseRow {
  id: string;
  sourceType: "user" | "channel_message" | "direct_message" | "thought";
  sourceId: string;
  reason: string;
  details?: string | null;
  status: "open" | "reviewing" | "resolved" | "rejected";
  priority: "low" | "medium" | "high";
  reporterId: string;
  assigneeId?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
}

export interface CaseDetail {
  id: string;
  sourceType: ModerationCaseRow["sourceType"];
  sourceId: string;
  reason: string;
  details: string | null;
  status: ModerationCaseRow["status"];
  priority: ModerationCaseRow["priority"];
  reporter: { id: string; displayName?: string; username?: string };
  reporterId: string;
  assigneeId: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  version: { status: string; reviewedAt: string | null; reviewedBy: string | null };
  evidence: {
    targetUser: unknown | null;
    channelMessage: {
      id: string;
      body: string;
      status: string;
      senderId: string;
      channel?: { id: string; slug: string; name: string } | null;
    } | null;
    directMessage: { id: string; body: string; status: string; senderId: string } | null;
    thought: {
      id: string;
      body: string;
      status: string;
      authorId: string;
    } | null;
  };
  history: {
    moderationActions: ModerationActionRow[];
    auditEvents: AuditRow[];
  };
}

export interface CasesQueryParams {
  state?: string;
  type?: string;
  assignee?: string;
  cursor?: string;
  limit?: string;
}

export interface ContentQueryParams {
  search?: string;
  status?: string;
  channelId?: string;
  cursor?: string;
  limit?: string;
}

export interface ContentThoughtRow {
  id: string;
  body: string;
  status: string;
  createdAt: string;
  authorId: string;
  authorDisplayName: string;
  authorUsername: string;
}

export interface ContentMessageRow {
  id: string;
  channelId: string;
  channelSlug: string;
  channelName: string;
  senderId: string;
  senderDisplayName: string;
  body: string;
  status: string;
  createdAt: string;
}

export type ContentRemoveKind = "thought" | "channel-message" | "direct-message";

export interface AdminChannel {
  id: string;
  name: string;
  slug: string;
  type: string;
  visibility: string;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
  toliId: string | null;
  toliName: string | null;
  systemManaged: boolean;
  activeMessages: number;
  lastMessageAt: string | null;
}

export interface ChannelMetrics {
  channel: {
    id: string;
    name: string;
    slug: string;
    type: string;
    toliName: string | null;
    systemManaged: boolean;
  };
  messages: { total: number; active: number; deleted: number; last7d: number };
  reports: number;
}

export interface ToliOverviewRow {
  id: string;
  name: string;
  description: string;
  motto: string;
  memberCount: number;
  channel: { id: string; slug: string; name: string; isActive: boolean } | null;
  activeMessages: number;
  lastMessageAt: string | null;
}

export interface BannedWordRow {
  id: string;
  word: string;
  severity: "low" | "medium" | "high";
  isActive: boolean;
  createdAt: string;
}

export interface BannedWordPreview {
  matches: Array<{ word: string; severity: string }>;
  wouldBlock: boolean;
  maskedText?: string;
  rulesChecked: number;
}

export interface AnalyticsBucket {
  bucket: string;
  registrations: number;
  messages: number;
  thoughts: number;
  reportsCreated: number;
  reportsResolved: number;
  activeUsers: number;
}

export interface AnalyticsOverview {
  from: string;
  to: string;
  granularity: "day" | "week";
  buckets: AnalyticsBucket[];
  totals: {
    registrations: number;
    messages: number;
    thoughts: number;
    reportsCreated: number;
    reportsResolved: number;
  };
}

export interface AnalyticsActivity {
  from: string;
  to: string;
  granularity: "day" | "week";
  buckets: AnalyticsBucket[];
}

export interface AnalyticsParams {
  from?: string;
  to?: string;
  granularity?: string;
}

export type OpsServiceStatus = "up" | "down" | "unknown";

export interface OpsHealth {
  status: "ok" | "degraded";
  timestamp: string;
  services: {
    api: OpsServiceStatus;
    database: OpsServiceStatus;
    redis: OpsServiceStatus;
    realtime: OpsServiceStatus;
    worker: OpsServiceStatus;
  };
  queuesFailedJobs: number | null;
}

export interface OpsQueue {
  name: string;
  counts: { waiting: number; active: number; delayed: number; completed: number; failed: number };
  workers: number;
  oldestWaitingAgeMs: number | null;
}

export interface FailedJob {
  id: string;
  queue: string;
  name: string;
  failedReason: string | null;
  failedAt: string;
  attemptsMade: number;
  retryable?: boolean;
}

export interface LegalNoticeItem {
  id: string;
  title: string;
  bodyPreview: string | null;
  adminId: unknown;
  recipientId: string;
  recipientDisplayName: string;
  deliveredAt: string;
  readAt: string | null;
}

export interface AuditRow {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  reason: string | null;
  createdAt: string;
}
