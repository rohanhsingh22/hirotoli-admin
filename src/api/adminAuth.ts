import { config } from "@/lib/config";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  refreshSessionOnce,
} from "@/lib/auth-token";
import type {
  AdminMe,
  AdminMfaStatus,
  AdminSessionRow,
  AdminSessionTokens,
  ApiEnvelope,
  MfaSetupResult,
  StaffInvitation,
  StaffMember,
} from "@/types/admin";

const CSRF_HEADERS: Record<string, string> = {
  "X-Requested-With": "XMLHttpRequest",
};

function authHeaders(): Record<string, string> {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseEnvelope<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      message?: unknown;
      code?: unknown;
    };
    const message =
      typeof body.message === "string" ? body.message : `Request failed (${response.status})`;
    const code =
      typeof body.code === "string" ? body.code : `HTTP_${response.status}`;
    throw Object.assign(new Error(message), {
      status: response.status,
      code,
    });
  }
  const body = (await response.json()) as ApiEnvelope<T>;
  return body.data;
}

/** Backend Google entry point. Browser redirect (not fetch) so OAuth + cookies work. */
export function adminGoogleLoginUrl(): string {
  return `${config.apiBaseUrl}/admin/auth/start/google`;
}

export async function fetchAdminMe(): Promise<AdminMe> {
  const request = () =>
    fetch(`${config.apiBaseUrl}/admin/me`, {
      credentials: "include",
      headers: { Accept: "application/json", ...authHeaders() },
    });
  const response = await request();
  if (response.status === 401 && (await refreshSessionOnce())) {
    return parseEnvelope<AdminMe>(await request());
  }
  return parseEnvelope<AdminMe>(response);
}

export async function fetchMfaStatus(): Promise<AdminMfaStatus> {
  const response = await fetch(`${config.apiBaseUrl}/admin/mfa/status`, {
    credentials: "include",
    headers: { Accept: "application/json", ...authHeaders() },
  });
  return parseEnvelope<AdminMfaStatus>(response);
}

export async function startMfaSetup(): Promise<MfaSetupResult> {
  const response = await fetch(`${config.apiBaseUrl}/admin/auth/mfa/setup`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...CSRF_HEADERS,
      ...authHeaders(),
    },
    body: "{}",
  });
  return parseEnvelope<MfaSetupResult>(response);
}

export async function confirmMfaEnroll(code: string): Promise<AdminSessionTokens> {
  const response = await fetch(`${config.apiBaseUrl}/admin/auth/mfa/enroll`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...CSRF_HEADERS,
      ...authHeaders(),
    },
    body: JSON.stringify({ code }),
  });
  const tokens = await parseEnvelope<AdminSessionTokens>(response);
  setAccessToken(tokens.accessToken);
  return tokens;
}

export async function verifyMfaCode(code: string): Promise<AdminSessionTokens> {
  const response = await fetch(`${config.apiBaseUrl}/admin/auth/mfa/verify`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...CSRF_HEADERS,
      ...authHeaders(),
    },
    body: JSON.stringify({ code }),
  });
  const tokens = await parseEnvelope<AdminSessionTokens>(response);
  setAccessToken(tokens.accessToken);
  return tokens;
}

export async function adminLogout(): Promise<void> {
  try {
    await fetch(`${config.apiBaseUrl}/admin/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...CSRF_HEADERS,
        ...authHeaders(),
      },
      body: "{}",
    });
  } catch {
    // Logout is best-effort; local session is cleared regardless.
  } finally {
    clearAccessToken();
  }
}

export async function listAdminSessions(): Promise<AdminSessionRow[]> {
  const data = await (async () => {
    const response = await fetch(`${config.apiBaseUrl}/admin/sessions`, {
      credentials: "include",
      headers: { Accept: "application/json", ...authHeaders() },
    });
    return parseEnvelope<{ sessions: AdminSessionRow[] } | AdminSessionRow[]>(response);
  })();
  return Array.isArray(data) ? data : data.sessions;
}

export async function revokeAdminSession(sessionId: string): Promise<void> {
  const response = await fetch(
    `${config.apiBaseUrl}/admin/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...CSRF_HEADERS,
        ...authHeaders(),
      },
    },
  );
  await parseEnvelope<unknown>(response);
}

export async function listStaff(): Promise<StaffMember[]> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff`, {
    credentials: "include",
    headers: { Accept: "application/json", ...authHeaders() },
  });
  const data = await parseEnvelope<{ staff: StaffMember[] }>(response);
  return data.staff;
}

export async function listInvitations(): Promise<StaffInvitation[]> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff/invitations`, {
    credentials: "include",
    headers: { Accept: "application/json", ...authHeaders() },
  });
  const data = await parseEnvelope<{ invitations: StaffInvitation[] }>(response);
  return data.invitations;
}

export async function createInvitation(
  userId: string,
  role: "owner" | "admin" | "moderator",
): Promise<{ token: string }> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff/invitations`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...CSRF_HEADERS,
      ...authHeaders(),
    },
    body: JSON.stringify({ userId, role }),
  });
  const data = await parseEnvelope<{ invitation: { token: string } }>(response);
  return data.invitation;
}

export async function changeStaffRole(
  userId: string,
  role: "owner" | "admin" | "moderator" | "user",
): Promise<void> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff/role-change`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...CSRF_HEADERS,
      ...authHeaders(),
    },
    body: JSON.stringify({ userId, role }),
  });
  await parseEnvelope<unknown>(response);
}

export async function resetStaffMfa(userId: string): Promise<void> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff/mfa/reset`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...CSRF_HEADERS, ...authHeaders() },
    body: JSON.stringify({ userId }),
  });
  await parseEnvelope<unknown>(response);
}

export async function revokeStaffInvitation(id: string): Promise<void> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff/invitations/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include",
    headers: { ...CSRF_HEADERS, ...authHeaders() },
  });
  await parseEnvelope<unknown>(response);
}

export async function revokeStaffSessions(id: string): Promise<void> {
  const response = await fetch(`${config.apiBaseUrl}/admin/staff/${encodeURIComponent(id)}/sessions`, {
    method: "DELETE",
    credentials: "include",
    headers: { ...CSRF_HEADERS, ...authHeaders() },
  });
  await parseEnvelope<unknown>(response);
}
