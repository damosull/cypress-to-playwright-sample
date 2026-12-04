import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";

// The same .env the app and cypress.config.ts read (seed password, page size).
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const desktop = { width: 1280, height: 1000 }; // cypress.config.ts viewport
const mobile = { width: 375, height: 667 }; // upstream's cypress:run:mobile viewport

export default defineConfig({
  testDir: "./tests",
  outputDir: "../.sample/playwright-results",

  // The app keeps all its data in one JSON file that every test reseeds, so tests run one at a
  // time. Parallel runs need a backend and data file per worker: see README.md.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 30_000,

  reporter: [["list"]],

  use: {
    baseURL: "http://localhost:3000",
    testIdAttribute: "data-test",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: desktop } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: desktop } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport: desktop } },
    // Mobile size only, as Cypress's mobile runs are: the app picks its layout from the width.
    { name: "mobile-chromium", use: { ...devices["Desktop Chrome"], viewport: mobile } },
  ],

  // Serves the built app as upstream's CI does. Reuses a running one (sample/stack.sh start).
  webServer: {
    command: "yarn build:ci && yarn start:ci",
    cwd: "..",
    url: "http://localhost:3001/testData/users",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
