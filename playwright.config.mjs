import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "tests",
  forbidOnly: true,
  workers: 1,
  reporter: "list",
  use: { baseURL },
  webServer: {
    command: "python3 -m http.server 4173 --bind 127.0.0.1",
    url: baseURL,
    timeout: 10000,
  },
});
