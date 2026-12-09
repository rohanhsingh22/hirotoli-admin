import { config } from "@/lib/config";

// The admin access token is kept in memory only.
let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null | undefined) {
  accessToken = typeof token === "string" && token.length > 0 ? token : null;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function clearAccessToken() {
  accessToken = null;
  refreshPromise = null;
}

async function doRefresh(): Promise<string | null> {
  try {
    const response = await fetch(`${config.apiBaseUrl}/admin/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
    });
    if (!response.ok) {
      setAccessToken(null);
      return null;
    }
    const body = (await response.json()) as {
      data?: { accessToken?: unknown };
      accessToken?: unknown;
    };
    const token =
      typeof body.data?.accessToken === "string"
        ? body.data.accessToken
        : typeof body.accessToken === "string"
          ? body.accessToken
          : null;
    setAccessToken(token);
    return token;
  } catch {
    setAccessToken(null);
    return null;
  }
}

export function refreshSessionOnce(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}
