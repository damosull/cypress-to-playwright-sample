import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// Live checks on app bugs found while moving the tests: playwright/app-bugs/. Kept apart from the
// five moved tests, so their runs and counts hold only the five.
//   npx playwright test -c playwright/app-bugs.config.ts
export default defineConfig({
  ...base,
  testDir: "./app-bugs",
  outputDir: "../.sample/playwright-app-bugs-results",
  // The bug was recorded at desktop size in the three engines (evidence/app-findings/).
  projects: (base.projects ?? []).filter((p) => p.name !== "mobile-chromium"),
});
