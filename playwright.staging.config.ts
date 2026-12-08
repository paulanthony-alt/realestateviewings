import { defineConfig, devices } from "@playwright/test";

/**
 * Runs the order → delivery workflow against an already-running server that
 * is connected to a REAL Supabase project (staging). It creates real rows and
 * storage objects: use only on a staging project, with test accounts
 * agent@example.test (customer) and studio@example.test (admin) whose password
 * is SEED_PASSWORD or "studio-demo-password".
 *
 *   E2E_BASE_URL=http://localhost:3000 npx playwright test -c playwright.staging.config.ts
 */
export default defineConfig({
  testDir: "e2e",
  testMatch: /workflow\.spec\.ts/,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "off", ...devices["Desktop Chrome"] },
});
