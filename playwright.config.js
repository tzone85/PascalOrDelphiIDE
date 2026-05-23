import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PHOLANI_E2E_PORT || "3456";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  reporter: [
    ["list"],
    ["html", { outputFolder: "tests/e2e/report", open: "never" }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node src/server.js`,
    url: `http://127.0.0.1:${PORT}`,
    timeout: 15_000,
    reuseExistingServer: false,
    env: {
      PORT,
      PHOLANI_FPC_BIN:
        process.env.PHOLANI_FPC_BIN ||
        `${process.cwd()}/tests/fixtures/fake-fpc.sh`,
      PHOLANI_TEMP_DIR: `${process.cwd()}/temp/e2e`,
      PHOLANI_CORS_ORIGINS: `http://127.0.0.1:${PORT},http://localhost:${PORT}`,
    },
  },
});
