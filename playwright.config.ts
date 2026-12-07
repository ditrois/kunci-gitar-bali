import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  fullyParallel: false,
  // Single-CPU CI builds the first development bundle inside the initial test.
  timeout: process.env.CI ? 120000 : 30000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    channel: "chromium",
    baseURL: "http://127.0.0.1:8081",
    viewport: { width: 390, height: 844 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npx expo start --web --port 8081",
    url: "http://127.0.0.1:8081",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
