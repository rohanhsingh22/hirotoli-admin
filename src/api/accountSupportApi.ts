import { baseApi } from "@/api/baseApi";
import type { ApiEnvelope } from "@/types/admin";

interface Economy {
  balance: number;
  transactions: { id: string; amount: number; reason: string; createdAt: string }[];
  gifts: { id: string; giftKey: string; direction: string; coinCost: number; appreciationPoints: number; source: string; createdAt: string }[];
  inventory: { itemId: string; eventId: string | null; acquiredAt: string }[];
}

interface HomeSupport {
  enabled: boolean;
  voiceConfigured: boolean;
  visitAudience: string;
  membership: { homeId: string; role: "OWNER" | "PARTICIPANT"; joinedAt: string } | null;
  pendingInvitations: number;
  pendingJoinRequests: number;
}

type Reward = { requestId: string; reason: string } &
  ({ kind: "coins"; amount: number } | { kind: "item"; itemId: string });

export const accountSupportApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getEconomy: build.query<Economy, string>({
      query: (id) => `/admin/users/${encodeURIComponent(id)}/economy`,
      transformResponse: (response: ApiEnvelope<Economy>) => response.data,
      providesTags: (_result, _error, id) => [{ type: "User", id: `economy:${id}` }],
    }),
    getRewardCatalog: build.query<{ items: { id: string; category: string }[] }, void>({
      query: () => "/admin/economy/reward-catalog",
      transformResponse: (response: ApiEnvelope<{ items: { id: string; category: string }[] }>) => response.data,
    }),
    grantReward: build.mutation<unknown, { id: string; reward: Reward }>({
      query: ({ id, reward }) => ({ url: `/admin/users/${encodeURIComponent(id)}/rewards`, method: "POST", body: reward }),
      invalidatesTags: (_result, _error, { id }) => [{ type: "User", id: `economy:${id}` }, "Audit"],
    }),
    retryCleanupJob: build.mutation<unknown, { queue: string; jobId: string; reason: string }>({
      query: (body) => ({ url: "/admin/ops/retry-cleanup-job", method: "POST", body }),
      invalidatesTags: ["Health", "Audit"],
    }),
    getHomeSupport: build.query<HomeSupport, string>({
      query: (id) => `/admin/users/${encodeURIComponent(id)}/home`,
      transformResponse: (response: ApiEnvelope<HomeSupport>) => response.data,
      providesTags: (_result, _error, id) => [{ type: "User", id: `home:${id}` }],
    }),
    removeHomeParticipant: build.mutation<unknown, { id: string; homeId: string; reason: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/users/${encodeURIComponent(id)}/home/remove-participant`, method: "POST", body }),
      invalidatesTags: (_result, _error, { id }) => [{ type: "User", id: `home:${id}` }, "Audit"],
    }),
  }),
});

export const {
  useGetEconomyQuery, useGetRewardCatalogQuery, useGrantRewardMutation,
  useGetHomeSupportQuery, useRemoveHomeParticipantMutation, useRetryCleanupJobMutation,
} = accountSupportApi;
