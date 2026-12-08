import { defineConfig } from "@playwright/test";
const port = Number(process.env.KUNCI_E2E_PORT ?? 8081);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("Invalid KUNCI_E2E_PORT");
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  fullyParallel: false,
  // Single-CPU CI builds the first development bundle inside the initial test.
  timeout: process.env.CI ? 120000 : 30000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    channel: "chromium",
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 390, height: 844 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `npx expo start --web --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
