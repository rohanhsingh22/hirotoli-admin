function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

function readEnv(key: string): string | undefined {
  return import.meta.env[key] as string | undefined;
}

const apiBaseUrlRaw = readEnv("VITE_API_BASE_URL") ?? "http://localhost:3000";
const useSameOriginApi = apiBaseUrlRaw === "/";
const adminAppUrlRaw =
  readEnv("VITE_ADMIN_APP_URL") ??
  (useSameOriginApi ? window.location.origin : "http://localhost:5174");

if (!useSameOriginApi && !/^https?:\/\//.test(apiBaseUrlRaw)) {
  throw new Error('VITE_API_BASE_URL must be an absolute http(s) URL or "/"');
}

export const config = {
  apiBaseUrl: useSameOriginApi ? window.location.origin : stripTrailingSlash(apiBaseUrlRaw),
  adminAppUrl: stripTrailingSlash(adminAppUrlRaw),
  envLabel: readEnv("VITE_ENV_LABEL") ?? "local",
  sentryDsn: readEnv("VITE_SENTRY_DSN") ?? "",
  useMockApi: (readEnv("VITE_USE_MOCK_API") ?? "true") !== "false",
  aiCopilotEnabled: (readEnv("VITE_AI_COPILOT_ENABLED") ?? "false") === "true",
} as const;
