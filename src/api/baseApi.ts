import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { config } from "@/lib/config";
import {
  getAccessToken,
  clearAccessToken,
  refreshSessionOnce,
} from "@/lib/auth-token";
import type { ApiErrorShape } from "@/types/admin";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: config.apiBaseUrl,
  credentials: "include",
  prepareHeaders: (headers) => {
    headers.set("Accept", "application/json");
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    // Proof of same-origin context for cookie-authenticated writes.
    // Bearer calls skip server CSRF, but the header is harmless.
    if (!headers.has("X-Requested-With")) {
      headers.set("X-Requested-With", "XMLHttpRequest");
    }
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const requestUrl = typeof args === "string" ? args : args.url;
  const canRefresh =
    requestUrl !== "/auth/refresh" && requestUrl !== "/admin/auth/refresh";

  if (canRefresh && result.error && result.error.status === 401) {
    const freshToken = await refreshSessionOnce();
    if (freshToken) {
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      clearAccessToken();
    }
  }
  return result;
};

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (typeof error === "object" && error !== null && "status" in error) {
    const e = error as { status?: unknown; data?: unknown };
    const status = typeof e.status === "number" ? e.status : 0;
    const data = e.data as Record<string, unknown> | undefined;
    const code =
      typeof data?.code === "string"
        ? data.code
        : status === 401
          ? "UNAUTHENTICATED"
          : status === 403
            ? "FORBIDDEN"
            : status === 409
              ? "CONFLICT"
              : status === 429
                ? "RATE_LIMITED"
                : "REQUEST_FAILED";
    const message =
      typeof data?.message === "string" ? data.message : "Request failed";
    return { status, code, message };
  }
  return { status: 0, code: "NETWORK_ERROR", message: "Network error" };
}

export const baseApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "AdminSession",
    "Overview",
    "Users",
    "User",
    "Cases",
    "Case",
    "Content",
    "Channels",
    "Tolis",
    "Dictionary",
    "Announcements",
    "Analytics",
    "Audit",
    "Health",
    "AI",
  ],
  endpoints: () => ({}),
});
