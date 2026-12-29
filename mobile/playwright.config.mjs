import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4176";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.mjs",
  forbidOnly: true,
  workers: 1,
  use: { baseURL, viewport: { width: 390, height: 844 } },
  webServer: {
    command: "node scripts/preview.mjs",
    env: { AIP_PREVIEW_PORT: "4176" },
    url: baseURL,
  },
});
