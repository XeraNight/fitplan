import { defineConfig, devices } from "@playwright/test";
import { DEPLOYED, WEB_URL } from "./settings.js";

// End-to-end tests of the 4 user stories (Technical Design §12.5): the screen of an iPhone 13
// in the installed Google Chrome. Without E2E_BASE_URL a local copy of the app is started first
// and stopped at the end.
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  reporter: "list",
  // on the deployed app the first answer of a sleeping function can take several seconds
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices["iPhone 13"],
    browserName: "chromium",
    channel: "chrome",
    baseURL: WEB_URL,
    screenshot: "only-on-failure",
  },
  webServer: DEPLOYED
    ? undefined
    : {
        command: "node localStack.js",
        url: WEB_URL,
        reuseExistingServer: true, // started by hand with: npm run stack -w @fitplan/e2e
        gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
      },
});
