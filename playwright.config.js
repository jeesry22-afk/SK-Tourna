import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.js",
  workers: 1,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:5197",
    channel: process.env.PW_CHANNEL || "msedge",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --port 5197 --strictPort",
    url: "http://127.0.0.1:5197",
    reuseExistingServer: false,
  },
});
