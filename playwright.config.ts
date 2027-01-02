import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const systemChrome = "/usr/bin/google-chrome";
const useSystemChrome = !process.env.CI && fs.existsSync(systemChrome);

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
    ...(useSystemChrome
      ? {
          launchOptions: {
            executablePath: systemChrome,
            args: ["--no-sandbox", "--disable-dev-shm-usage"]
          }
        }
      : {})
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } }
    }
  ],
  webServer: {
    command: "npx vite preview --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
