import { baseApi } from "@/api/baseApi";
import { config } from "@/lib/config";
import {
  mockAnalyticsBuckets,
  mockAudit,
  mockBannedWords,
  mockCases,
  mockChannelMessages,
  mockChannels,
  mockMe,
  mockNotices,
  mockOpsHealth,
  mockOpsQueues,
  mockOverview,
  mockThoughts,
  mockTolis,
  mockUsers,
} from "@/api/mockData";
import type {
  AdminChannel,
  AdminMe,
  AdminUserDetail,
  AdminUserRow,
  AnalyticsActivity,
  AnalyticsOverview,
  AnalyticsParams,
  ApiEnvelope,
  AuditQueryParams,
  AuditRow,
  BannedWordPreview,
  BannedWordRow,
  CaseDetail,
  CasesQueryParams,
  ChannelMetrics,
  ContentMessageRow,
  ContentQueryParams,
  ContentRemoveKind,
  ContentThoughtRow,
  FailedJob,
  LegalNoticeItem,
  ModerationCaseRow,
  OpsHealth,
  OpsQueue,
  OverviewMetrics,
  OverviewQueryParams,
  ToliOverviewRow,
  UserModerationHistory,
  UsersQueryParams,
} from "@/types/admin";

// Phase 3: overview/users/audit/cases/content hit the real backend when mocks
// are off. Paths match docs/API_CONTRACTS.md and E:\backend AdminController.

export function toQueryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, value);
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function filterMockUsers(params: UsersQueryParams | void): {
  items: AdminUserRow[];
  nextCursor: string | null;
  hasMore: boolean;
} {
  const p = (params ?? {}) as UsersQueryParams;
  const limit = Math.min(Math.max(Number(p.limit ?? 20) || 20, 1), 100);
  const search = (p.search ?? "").trim().toLowerCase();
  const sorted = [...mockUsers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const filtered = sorted.filter((u) => {
    if (p.status && u.status !== p.status) return false;
    if (p.role && u.role !== p.role) return false;
    if (search) {
      const hay = `${u.displayName} ${u.username} ${u.publicUserId}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    if (p.cursor && !(u.createdAt < p.cursor)) return false;
    return true;
  });
  const page = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  return {
    items: page,
    nextCursor: hasMore ? page[page.length - 1].createdAt : null,
    hasMore,
  };
}

export function filterMockAudit(params: AuditQueryParams | void): {
  items: AuditRow[];
  nextCursor: string | null;
  hasMore: boolean;
} {
  const p = (params ?? {}) as AuditQueryParams;
  const limit = Math.min(Math.max(Number(p.limit ?? 20) || 20, 1), 100);
  const sorted = [...mockAudit].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const filtered = sorted.filter((row) => {
    if (p.actorId && row.actorId !== p.actorId) return false;
    if (p.action && !row.action.toLowerCase().includes(p.action.toLowerCase())) return false;
    if (p.from && !(row.createdAt >= p.from)) return false;
    if (p.to && !(row.createdAt <= p.to)) return false;
    if (p.cursor && !(row.createdAt < p.cursor)) return false;
    return true;
  });
  const page = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  return {
    items: page,
    nextCursor: hasMore ? page[page.length - 1].createdAt : null,
    hasMore,
  };
}

export function filterMockCases(params: CasesQueryParams | void): {
  items: ModerationCaseRow[];
  nextCursor: string | null;
  hasMore: boolean;
} {
  const p = (params ?? {}) as CasesQueryParams;
  const limit = Math.min(Math.max(Number(p.limit ?? 20) || 20, 1), 100);
  const sorted = [...mockCases].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const filtered = sorted.filter((c) => {
    if (p.state && c.status !== p.state) return false;
    if (p.type && c.sourceType !== p.type) return false;
    if (p.assignee && c.assigneeId !== p.assignee) return false;
    if (p.cursor && !(c.createdAt < p.cursor)) return false;
    return true;
  });
  const page = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  return {
    items: page,
    nextCursor: hasMore ? page[page.length - 1].createdAt : null,
    hasMore,
  };
}

export function mockCaseDetail(id: string): CaseDetail | null {
  const row = mockCases.find((c) => c.id === id);
  if (!row) return null;
  const isDM = row.sourceType === "direct_message";
  return {
    id: row.id,
    sourceType: row.sourceType,
    sourceId: row.sourceId,
    reason: row.reason,
    details: row.details ?? null,
    status: row.status,
    priority: row.priority,
    reporter: { id: row.reporterId, displayName: "Preview Reporter", username: "reporter" },
    reporterId: row.reporterId,
    assigneeId: row.assigneeId ?? null,
    createdAt: row.createdAt,
    reviewedAt: row.reviewedAt ?? null,
    reviewedBy: row.assigneeId ?? null,
    version: {
      status: row.status,
      reviewedAt: row.reviewedAt ?? null,
      reviewedBy: row.assigneeId ?? null,
    },
    evidence: {
      targetUser: null,
      channelMessage:
        row.sourceType === "channel_message"
          ? {
              id: row.sourceId,
              body: "Preview channel message body (reported evidence).",
              status: "active",
              senderId: "u-003",
              channel: { id: "c-vector", slug: "vector-general", name: "Vector General" },
            }
          : null,
      directMessage: isDM
        ? {
            id: row.sourceId,
            body: "Preview reported DM (single message only, no thread).",
            status: "active",
            senderId: "u-003",
          }
        : null,
      thought:
        row.sourceType === "thought"
          ? { id: row.sourceId, body: "Preview thought body.", status: "active", authorId: "u-003" }
          : null,
    },
    history: {
      moderationActions: [],
      auditEvents: mockAudit.filter((a) => a.targetId === row.sourceId),
    },
  };
}

function mockUserDetail(id: string): AdminUserDetail | null {
  const row = mockUsers.find((u) => u.id === id);
  if (!row) return null;
  return {
    id: row.id,
    publicUserId: row.publicUserId,
    displayName: row.displayName,
    username: row.username,
    avatarUrl: null,
    toli: row.toli,
    status: row.status,
    role: row.role,
    createdAt: row.createdAt,
    activity: { thoughts: 0, channelMessages: 0, directMessages: 0 },
    safety: {
      openReports: mockCases.filter((c) => c.reporterId === row.id).length,
      sanctions: mockAudit.filter((a) => a.targetId === row.id).length,
    },
  };
}

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminMe: build.query<AdminMe, void>({
      providesTags: ["AdminSession"],
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: mockMe };
        const result = await baseQuery({ url: "/admin/me", method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<AdminMe>;
        return { data: envelope.data };
      },
    }),
    getOverview: build.query<OverviewMetrics, OverviewQueryParams | void>({
      providesTags: ["Overview"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const p = (params ?? {}) as OverviewQueryParams;
          return {
            data: {
              ...mockOverview,
              from: p.from ?? new Date(Date.now() - 30 * 86400_000).toISOString(),
              to: p.to ?? new Date().toISOString(),
            },
          };
        }
        const qs = toQueryString({
          from: (params as OverviewQueryParams | undefined)?.from,
          to: (params as OverviewQueryParams | undefined)?.to,
        });
        const result = await baseQuery({ url: `/admin/overview${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<Omit<OverviewMetrics, "source" | "lastUpdatedAt">>;
        return {
          data: {
            ...envelope.data,
            source: "api",
            lastUpdatedAt: envelope.data.to ?? new Date().toISOString(),
          },
        };
      },
    }),
    listUsers: build.query<
      { items: AdminUserRow[]; nextCursor: string | null; hasMore: boolean },
      UsersQueryParams | void
    >({
      providesTags: ["Users"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: filterMockUsers(params) };
        const p = (params ?? {}) as UsersQueryParams;
        const qs = toQueryString({
          search: p.search,
          status: p.status,
          role: p.role,
          cursor: p.cursor,
          limit: p.limit,
        });
        const result = await baseQuery({ url: `/admin/users${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: AdminUserRow[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
    getUserDetail: build.query<AdminUserDetail, string>({
      providesTags: (_result, _error, id) => [{ type: "User", id }],
      queryFn: async (id, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const detail = mockUserDetail(id);
          if (!detail) {
            return {
              error: {
                status: 404,
                data: { code: "USER_NOT_FOUND", message: "User not found" },
              },
            };
          }
          return { data: detail };
        }
        const result = await baseQuery({
          url: `/admin/users/${encodeURIComponent(id)}`,
          method: "GET",
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ user: AdminUserDetail }>;
        return { data: envelope.data.user };
      },
    }),
    getUserModerationHistory: build.query<UserModerationHistory, string>({
      providesTags: (_result, _error, id) => [{ type: "User", id }],
      queryFn: async (id, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const detail = mockUserDetail(id);
          if (!detail) {
            return {
              error: {
                status: 404,
                data: { code: "USER_NOT_FOUND", message: "User not found" },
              },
            };
          }
          return {
            data: {
              moderationActions: [],
              auditEvents: mockAudit.filter((a) => a.targetId === id),
              reports: [],
            },
          };
        }
        const result = await baseQuery({
          url: `/admin/users/${encodeURIComponent(id)}/moderation-history`,
          method: "GET",
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<UserModerationHistory>;
        return { data: envelope.data };
      },
    }),
    sanctionUser: build.mutation<
      { id: string; status: string },
      { id: string; kind: "mute" | "unmute" | "ban" | "unban"; reason: string }
    >({
      invalidatesTags: (_result, _error, arg) => [
        { type: "User", id: arg.id },
        "Users",
        "Overview",
        "Audit",
      ],
      queryFn: async (arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return {
            error: {
              status: 501,
              data: {
                code: "MOCK_WRITE_BLOCKED",
                message: "Sanctions need the backend (VITE_USE_MOCK_API=false).",
              },
            },
          };
        }
        if (!arg.reason || arg.reason.trim().length === 0) {
          return {
            error: {
              status: 400,
              data: { code: "REASON_REQUIRED", message: "A reason is required." },
            },
          };
        }
        const result = await baseQuery({
          url: `/admin/users/${encodeURIComponent(arg.id)}/${arg.kind}`,
          method: "POST",
          body: { reason: arg.reason.trim().slice(0, 500) },
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ user: { id: string; status: string } }>;
        return { data: envelope.data.user };
      },
    }),
    listCases: build.query<
      { items: ModerationCaseRow[]; nextCursor: string | null; hasMore: boolean },
      CasesQueryParams | void
    >({
      providesTags: ["Cases"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: filterMockCases(params) };
        const p = (params ?? {}) as CasesQueryParams;
        const qs = toQueryString({
          state: p.state,
          type: p.type,
          assignee: p.assignee,
          cursor: p.cursor,
          limit: p.limit,
        });
        const result = await baseQuery({ url: `/admin/moderation/cases${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: ModerationCaseRow[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
    getCaseDetail: build.query<CaseDetail, string>({
      providesTags: (_result, _error, id) => [
        { type: "Case", id },
        "Cases",
      ],
      queryFn: async (id, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const detail = mockCaseDetail(decodeURIComponent(id));
          if (!detail) {
            return {
              error: { status: 404, data: { code: "CASE_NOT_FOUND", message: "Case not found" } },
            };
          }
          return { data: detail };
        }
        const result = await baseQuery({
          url: `/admin/moderation/cases/${encodeURIComponent(encodeURIComponent(id))}`,
          method: "GET",
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<CaseDetail>;
        return { data: envelope.data };
      },
    }),
    claimCase: build.mutation<{ caseId: string }, string>({
      invalidatesTags: (_result, _error, id) => [{ type: "Case", id }, "Cases", "Audit"],
      queryFn: async (id, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return {
            error: {
              status: 501,
              data: { code: "MOCK_WRITE_BLOCKED", message: "Claim needs the backend." },
            },
          };
        }
        const result = await baseQuery({
          url: `/admin/moderation/cases/${encodeURIComponent(encodeURIComponent(id))}/claim`,
          method: "POST",
          body: {},
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ caseId: string }>;
        return { data: envelope.data };
      },
    }),
    resolveCase: build.mutation<
      unknown,
      { id: string; status: "resolved" | "rejected"; reason: string; expectedReviewedAt?: string }
    >({
      invalidatesTags: (_result, _error, arg) => [
        { type: "Case", id: arg.id },
        "Cases",
        "Audit",
        "Overview",
      ],
      queryFn: async (arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return {
            error: {
              status: 501,
              data: { code: "MOCK_WRITE_BLOCKED", message: "Resolve needs the backend." },
            },
          };
        }
        if (!arg.reason?.trim()) {
          return {
            error: { status: 400, data: { code: "REASON_REQUIRED", message: "Reason required." } },
          };
        }
        const result = await baseQuery({
          url: `/admin/moderation/cases/${encodeURIComponent(encodeURIComponent(arg.id))}/resolve`,
          method: "POST",
          body: {
            status: arg.status,
            reason: arg.reason.trim().slice(0, 500),
            ...(arg.expectedReviewedAt ? { expectedReviewedAt: arg.expectedReviewedAt } : {}),
          },
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<unknown>;
        return { data: envelope.data };
      },
    }),
    listThoughts: build.query<
      { items: ContentThoughtRow[]; nextCursor: string | null; hasMore: boolean },
      ContentQueryParams | void
    >({
      providesTags: ["Content"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const p = (params ?? {}) as ContentQueryParams;
          const limit = Math.min(Math.max(Number(p.limit ?? 20) || 20, 1), 100);
          const filtered = mockThoughts.filter((t) => {
            if (p.search && !t.body.toLowerCase().includes(p.search.toLowerCase())) return false;
            if (p.status && t.status !== p.status) return false;
            if (p.cursor && !(t.createdAt < p.cursor)) return false;
            return true;
          });
          const page = filtered.slice(0, limit);
          return {
            data: {
              items: page,
              nextCursor: filtered.length > limit ? page[page.length - 1].createdAt : null,
              hasMore: filtered.length > limit,
            },
          };
        }
        const p = (params ?? {}) as ContentQueryParams;
        const qs = toQueryString({
          search: p.search,
          status: p.status,
          cursor: p.cursor,
          limit: p.limit,
        });
        const result = await baseQuery({ url: `/admin/content/thoughts${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: ContentThoughtRow[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
    listChannelMessages: build.query<
      { items: ContentMessageRow[]; nextCursor: string | null; hasMore: boolean },
      ContentQueryParams | void
    >({
      providesTags: ["Content"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const p = (params ?? {}) as ContentQueryParams;
          const limit = Math.min(Math.max(Number(p.limit ?? 20) || 20, 1), 100);
          const filtered = mockChannelMessages.filter((m) => {
            if (p.channelId && m.channelId !== p.channelId) return false;
            if (p.status && m.status !== p.status) return false;
            if (p.cursor && !(m.createdAt < p.cursor)) return false;
            return true;
          });
          const page = filtered.slice(0, limit);
          return {
            data: {
              items: page,
              nextCursor: filtered.length > limit ? page[page.length - 1].createdAt : null,
              hasMore: filtered.length > limit,
            },
          };
        }
        const p = (params ?? {}) as ContentQueryParams;
        const qs = toQueryString({
          channelId: p.channelId,
          status: p.status,
          cursor: p.cursor,
          limit: p.limit,
        });
        const result = await baseQuery({
          url: `/admin/content/channel-messages${qs}`,
          method: "GET",
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: ContentMessageRow[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
    removeContent: build.mutation<
      unknown,
      { kind: ContentRemoveKind; id: string; reason: string }
    >({
      invalidatesTags: ["Content", "Cases", "Audit"],
      queryFn: async (arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return {
            error: {
              status: 501,
              data: { code: "MOCK_WRITE_BLOCKED", message: "Removal needs the backend." },
            },
          };
        }
        if (!arg.reason?.trim()) {
          return {
            error: { status: 400, data: { code: "REASON_REQUIRED", message: "Reason required." } },
          };
        }
        const path =
          arg.kind === "thought"
            ? `/admin/thoughts/${encodeURIComponent(arg.id)}`
            : arg.kind === "channel-message"
              ? `/admin/channel-messages/${encodeURIComponent(arg.id)}`
              : `/admin/direct-messages/${encodeURIComponent(arg.id)}`;
        const result = await baseQuery({
          url: path,
          method: "DELETE",
          body: { reason: arg.reason.trim().slice(0, 500) },
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<unknown>;
        return { data: envelope.data };
      },
    }),
    listChannels: build.query<AdminChannel[], void>({
      providesTags: ["Channels"],
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: [...mockChannels] };
        const result = await baseQuery({ url: "/admin/channels", method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ channels: AdminChannel[] }>;
        return { data: envelope.data.channels };
      },
    }),
    getChannelMetrics: build.query<ChannelMetrics, string>({
      queryFn: async (id, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const c = mockChannels.find((m) => m.id === id);
          if (!c) {
            return { error: { status: 404, data: { code: "CHANNEL_NOT_FOUND", message: "Channel not found" } } };
          }
          return {
            data: {
              channel: { id: c.id, name: c.name, slug: c.slug, type: c.type, toliName: c.toliName, systemManaged: c.systemManaged },
              messages: { total: c.activeMessages, active: c.activeMessages, deleted: 0, last7d: 0 },
              reports: 0,
            },
          };
        }
        const result = await baseQuery({ url: `/admin/channels/${encodeURIComponent(id)}/metrics`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<ChannelMetrics>;
        return { data: envelope.data };
      },
    }),
    saveChannel: build.mutation<
      unknown,
      { id?: string; name: string; slug: string; type: string; visibility?: string; isActive?: boolean; sortOrder?: number }
    >({
      invalidatesTags: ["Channels"],
      queryFn: async (arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return { error: { status: 501, data: { code: "MOCK_WRITE_BLOCKED", message: "Channel writes need the backend." } } };
        }
        const isEdit = !!arg.id;
        const result = await baseQuery({
          url: isEdit ? `/admin/channels/${encodeURIComponent(arg.id as string)}` : "/admin/channels",
          method: isEdit ? "PATCH" : "POST",
          body: {
            name: arg.name,
            slug: arg.slug,
            type: arg.type,
            ...(arg.visibility ? { visibility: arg.visibility } : {}),
            ...(arg.isActive !== undefined ? { isActive: arg.isActive } : {}),
            ...(arg.sortOrder !== undefined ? { sortOrder: arg.sortOrder } : {}),
          },
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<unknown>;
        return { data: envelope.data };
      },
    }),
    listTolis: build.query<ToliOverviewRow[], void>({
      providesTags: ["Tolis"],
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: [...mockTolis] };
        const result = await baseQuery({ url: "/admin/tolis/overview", method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ tolis: ToliOverviewRow[] }>;
        return { data: envelope.data.tolis };
      },
    }),
    listBannedWords: build.query<BannedWordRow[], void>({
      providesTags: ["Dictionary"],
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: [...mockBannedWords] };
        const result = await baseQuery({ url: "/admin/banned-words", method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ bannedWords: BannedWordRow[] }>;
        return { data: envelope.data.bannedWords };
      },
    }),
    saveBannedWord: build.mutation<
      unknown,
      { id?: string; word?: string; severity?: string; isActive?: boolean }
    >({
      invalidatesTags: ["Dictionary"],
      queryFn: async (arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return { error: { status: 501, data: { code: "MOCK_WRITE_BLOCKED", message: "Dictionary writes need the backend." } } };
        }
        const isEdit = !!arg.id;
        const result = await baseQuery({
          url: isEdit ? `/admin/banned-words/${encodeURIComponent(arg.id as string)}` : "/admin/banned-words",
          method: isEdit ? "PATCH" : "POST",
          body: {
            ...(arg.word !== undefined ? { word: arg.word } : {}),
            ...(arg.severity ? { severity: arg.severity } : {}),
            ...(arg.isActive !== undefined ? { isActive: arg.isActive } : {}),
          },
        });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<unknown>;
        return { data: envelope.data };
      },
    }),
    deleteBannedWord: build.mutation<unknown, string>({
      invalidatesTags: ["Dictionary"],
      queryFn: async (id, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return { error: { status: 501, data: { code: "MOCK_WRITE_BLOCKED", message: "Dictionary writes need the backend." } } };
        }
        const result = await baseQuery({ url: `/admin/banned-words/${encodeURIComponent(id)}`, method: "DELETE" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<unknown>;
        return { data: envelope.data };
      },
    }),
    previewBannedWords: build.mutation<BannedWordPreview, string>({
      queryFn: async (text, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          const lower = text.toLowerCase();
          const matches = mockBannedWords
            .filter((r) => r.isActive && new RegExp(`(^|\\W)${r.word}(?=\\W|$)`, "i").test(lower))
            .map((r) => ({ word: r.word, severity: r.severity }));
          const maskedText = matches.reduce(
            (body, { word }) => body.replace(
              new RegExp("(?<!\\w)" + word + "(?!\\w)", "gi"),
              "*".repeat(Math.max(1, word.match(/\p{L}/gu)?.length ?? 0)),
            ),
            text,
          );
          return { data: { matches, maskedText, wouldBlock: matches.length > 0, rulesChecked: mockBannedWords.length } };
        }
        const result = await baseQuery({ url: "/admin/banned-words/preview", method: "POST", body: { text } });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<BannedWordPreview>;
        return { data: envelope.data };
      },
    }),
    sendNotice: build.mutation<unknown, { userId: string; title: string; body: string }>({
      invalidatesTags: ["Announcements"],
      queryFn: async (arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return { error: { status: 501, data: { code: "MOCK_WRITE_BLOCKED", message: "Notices need the backend." } } };
        }
        const result = await baseQuery({ url: "/admin/legal-notices", method: "POST", body: arg });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<unknown>;
        return { data: envelope.data };
      },
    }),
    listNotices: build.query<{ items: LegalNoticeItem[]; nextCursor: string | null; hasMore: boolean }, { cursor?: string; limit?: string } | void>({
      providesTags: ["Announcements"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return { data: { items: [...mockNotices], nextCursor: null, hasMore: false } };
        }
        const p = (params ?? {}) as { cursor?: string; limit?: string };
        const qs = toQueryString({ cursor: p.cursor, limit: p.limit });
        const result = await baseQuery({ url: `/admin/legal-notices${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: LegalNoticeItem[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
    getAnalyticsOverview: build.query<AnalyticsOverview, AnalyticsParams | void>({
      providesTags: ["Analytics"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return {
            data: {
              from: mockAnalyticsBuckets[0].bucket,
              to: mockAnalyticsBuckets[mockAnalyticsBuckets.length - 1].bucket,
              granularity: "day",
              buckets: [...mockAnalyticsBuckets],
              totals: {
                registrations: mockAnalyticsBuckets.reduce((t, b) => t + b.registrations, 0),
                messages: mockAnalyticsBuckets.reduce((t, b) => t + b.messages, 0),
                thoughts: mockAnalyticsBuckets.reduce((t, b) => t + b.thoughts, 0),
                reportsCreated: mockAnalyticsBuckets.reduce((t, b) => t + b.reportsCreated, 0),
                reportsResolved: mockAnalyticsBuckets.reduce((t, b) => t + b.reportsResolved, 0),
              },
            },
          };
        }
        const p = (params ?? {}) as AnalyticsParams;
        const qs = toQueryString({ from: p.from, to: p.to });
        const result = await baseQuery({ url: `/admin/analytics/overview${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<AnalyticsOverview>;
        return { data: envelope.data };
      },
    }),
    getAnalyticsActivity: build.query<AnalyticsActivity, AnalyticsParams | void>({
      providesTags: ["Analytics"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) {
          return {
            data: {
              from: mockAnalyticsBuckets[0].bucket,
              to: mockAnalyticsBuckets[mockAnalyticsBuckets.length - 1].bucket,
              granularity: "day",
              buckets: [...mockAnalyticsBuckets],
            },
          };
        }
        const p = (params ?? {}) as AnalyticsParams;
        const qs = toQueryString({ from: p.from, to: p.to, granularity: p.granularity });
        const result = await baseQuery({ url: `/admin/analytics/activity${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<AnalyticsActivity>;
        return { data: envelope.data };
      },
    }),
    getOpsHealth: build.query<OpsHealth, void>({
      providesTags: ["Health"],
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: { ...mockOpsHealth } };
        const result = await baseQuery({ url: "/admin/ops/health", method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<OpsHealth>;
        return { data: envelope.data };
      },
    }),
    getOpsQueues: build.query<OpsQueue[], void>({
      providesTags: ["Health"],
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: [...mockOpsQueues] };
        const result = await baseQuery({ url: "/admin/ops/queues", method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{ queues: OpsQueue[] }>;
        return { data: envelope.data.queues };
      },
    }),
    getFailedJobs: build.query<
      { items: FailedJob[]; nextCursor: string | null; hasMore: boolean },
      { cursor?: string; limit?: string } | void
    >({
      providesTags: ["Health"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: { items: [], nextCursor: null, hasMore: false } };
        const p = (params ?? {}) as { cursor?: string; limit?: string };
        const qs = toQueryString({ cursor: p.cursor, limit: p.limit });
        const result = await baseQuery({ url: `/admin/ops/failed-jobs${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: FailedJob[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
    listAudit: build.query<
      { items: AuditRow[]; nextCursor: string | null; hasMore: boolean },
      AuditQueryParams | void
    >({
      providesTags: ["Audit"],
      queryFn: async (params, _api, _extra, baseQuery) => {
        if (config.useMockApi) return { data: filterMockAudit(params) };
        const p = (params ?? {}) as AuditQueryParams;
        const qs = toQueryString({
          actorId: p.actorId,
          action: p.action,
          from: p.from,
          to: p.to,
          cursor: p.cursor,
          limit: p.limit,
        });
        const result = await baseQuery({ url: `/admin/audit${qs}`, method: "GET" });
        if (result.error) return { error: result.error };
        const envelope = result.data as ApiEnvelope<{
          items: AuditRow[];
          nextCursor: string | null;
          hasMore: boolean;
        }>;
        return { data: envelope.data };
      },
    }),
  }),
});

export const {
  useGetAdminMeQuery,
  useGetOverviewQuery,
  useListUsersQuery,
  useGetUserDetailQuery,
  useGetUserModerationHistoryQuery,
  useSanctionUserMutation,
  useListCasesQuery,
  useGetCaseDetailQuery,
  useClaimCaseMutation,
  useResolveCaseMutation,
  useListThoughtsQuery,
  useListChannelMessagesQuery,
  useRemoveContentMutation,
  useListChannelsQuery,
  useGetChannelMetricsQuery,
  useSaveChannelMutation,
  useListTolisQuery,
  useListBannedWordsQuery,
  useSaveBannedWordMutation,
  useDeleteBannedWordMutation,
  usePreviewBannedWordsMutation,
  useSendNoticeMutation,
  useListNoticesQuery,
  useGetAnalyticsOverviewQuery,
  useGetAnalyticsActivityQuery,
  useGetOpsHealthQuery,
  useGetOpsQueuesQuery,
  useGetFailedJobsQuery,
  useListAuditQuery,
} = adminApi;

export type { ApiEnvelope };
