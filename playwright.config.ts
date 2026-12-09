import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5174",
  },
  webServer: {
    command: "npm run preview -- --port 5174",
    port: 5174,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
