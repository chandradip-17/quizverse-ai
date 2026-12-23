import { defineConfig, devices } from "@playwright/test";

/** Runs against the production build, with its own data folder. Run `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 12_000 },
  fullyParallel: true,
  workers: 3,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run start -- -p 3100",
    url: "http://localhost:3100/api/status",
    env: { QUIZVERSE_DATA_DIR: ".data-e2e" },
    reuseExistingServer: false,
  },
});
