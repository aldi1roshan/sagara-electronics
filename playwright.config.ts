import { defineConfig, devices } from "@playwright/test";

const port = 3100;

// Runs against a production build (`npm run build`) and the local Supabase stack with seed data.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  projects: [
    { name: "setup", testMatch: "setup.ts" },
    { name: "chromium", testMatch: "*.spec.ts", dependencies: ["setup"] },
  ],
  webServer: { command: `npm run start -- -p ${port}`, url: `http://localhost:${port}/icon.svg`, reuseExistingServer: false },
});
