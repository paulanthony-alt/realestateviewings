import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against a production build using the LOCAL backend
 * (no external accounts) with freshly seeded fictional data in .data-e2e/.
 */
const PORT = 3300;
const env = {
  DATA_BACKEND: "local",
  ALLOW_LOCAL_BACKEND_IN_PRODUCTION: "true",
  LOCAL_DEV_SECRET: "e2e-only-secret-not-for-production",
  LOCAL_DATA_DIR: ".data-e2e",
  NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /public\.spec\.ts/ },
  ],
  webServer: {
    command: `node scripts/seed-local.mjs --reset && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
