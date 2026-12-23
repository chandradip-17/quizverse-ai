import { defineConfig, devices } from "@playwright/test";

const app = (port: number, env: Record<string, string>) => ({
  command: `npm run start -- -p ${port}`,
  url: `http://localhost:${port}/api/status`,
  env,
  reuseExistingServer: false,
});

/**
 * Runs against the production build, once in demo mode and once with a database.
 * Run `npm run build` first.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 12_000 },
  fullyParallel: true,
  workers: 6,
  reporter: [["list"]],
  use: { trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  projects: [
    { name: "demo", use: { baseURL: "http://localhost:3100" }, testIgnore: "accounts.spec.ts" },
    { name: "database", use: { baseURL: "http://localhost:3101" } },
  ],
  webServer: [
    { command: "node tests/e2e/postgres.mjs 5499 5498", url: "http://127.0.0.1:5498", reuseExistingServer: false },
    app(3100, { QUIZVERSE_DATA_DIR: ".data-e2e", DATABASE_URL: "" }),
    app(3101, { DATABASE_URL: "postgres://postgres:postgres@127.0.0.1:5499/postgres?sslmode=disable" }),
  ],
});
