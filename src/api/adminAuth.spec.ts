import { afterEach, describe, expect, it, vi } from "vitest";
import { adminGoogleLoginUrl, fetchAdminMe } from "@/api/adminAuth";
import { setAccessToken, getAccessToken, clearAccessToken } from "@/lib/auth-token";
import { hasPermission } from "@/lib/permissions";

describe("Admin auth", () => {
  afterEach(() => {
    clearAccessToken();
    vi.unstubAllGlobals();
  });

  it("restores the session from the refresh cookie when startup has no bearer token", async () => {
    const me = { displayName: "Test Owner", role: "owner" };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ data: { accessToken: "restored-token" } }))
      .mockResolvedValueOnce(Response.json({ data: me }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAdminMe()).resolves.toEqual(me);
    expect(fetchMock).toHaveBeenNthCalledWith(2, expect.stringMatching(/\/admin\/auth\/refresh$/), expect.objectContaining({
      method: "POST",
      credentials: "include",
      headers: expect.objectContaining({ "X-Requested-With": "XMLHttpRequest" }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, expect.stringMatching(/\/admin\/me$/), expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer restored-token" }),
    }));
  });

  it("points Google login at the backend admin entry", () => {
    expect(adminGoogleLoginUrl()).toMatch(/\/admin\/auth\/start\/google$/);
  });

  it("keeps the access token in memory only", () => {
    setAccessToken("tok-123");
    expect(getAccessToken()).toBe("tok-123");
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });

  it("gates staff management to owner", () => {
    expect(hasPermission("owner", "staff.manage")).toBe(true);
    expect(hasPermission("admin", "staff.manage")).toBe(false);
    expect(hasPermission("moderator", "users.ban")).toBe(false);
    expect(hasPermission("moderator", "reports.read")).toBe(true);
  });
});
