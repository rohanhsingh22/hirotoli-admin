import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("uses the page origin for proxied admin API calls and invitation links", async () => {
  vi.stubEnv("VITE_API_BASE_URL", "/");
  vi.stubEnv("VITE_ADMIN_APP_URL", undefined);
  vi.stubEnv("VITE_USE_MOCK_API", "false");

  const { config } = await import("./config");
  const { adminGoogleLoginUrl } = await import("@/api/adminAuth");

  expect(adminGoogleLoginUrl()).toBe(`${window.location.origin}/admin/auth/start/google`);
  expect(config.adminAppUrl).toBe(window.location.origin);
  expect(config.useMockApi).toBe(false);
});
