import { test as base, expect } from "@playwright/test";
import { API_URL, seedDatabase, TestData } from "./api";
import { AppActions } from "./app";

/** Cypress's `isMobile()`: the viewport is narrower than this (cypress.config.ts). */
const MOBILE_VIEWPORT_WIDTH_BREAKPOINT = 414;

type Fixtures = {
  /** Reseeds the database before every test: Cypress's `cy.task("db:seed")` in each beforeEach. */
  seed: void;
  /** Strips If-None-Match from API requests, as cypress/support/e2e.ts does for every test. */
  freshApiResponses: void;
  /** Lookups in the seeded data: Cypress's `cy.database("find" | "filter", ...)`. */
  testData: TestData;
  /** Whether this project uses the app's mobile layout: Cypress's `isMobile()`. */
  mobileLayout: boolean;
  /** The XState shortcuts. Using this fixture turns on the app's test hook (see AppActions). */
  app: AppActions;
};

export const test = base.extend<Fixtures>({
  seed: [
    async ({ request }, use) => {
      await seedDatabase(request);
      await use();
    },
    { auto: true },
  ],

  freshApiResponses: [
    async ({ context }, use) => {
      // Express answers repeat GETs with 304 Not Modified, which carries no body to read.
      // Cypress's support file deletes If-None-Match so every response has a body; this does
      // the same. (Routing also turns off the browser cache in Playwright.)
      await context.route(`${API_URL}/**`, async (route) => {
        const headers = { ...route.request().headers() };
        delete headers["if-none-match"];
        await route.fallback({ headers });
      });
      await use();
    },
    { auto: true },
  ],

  testData: async ({ request }, use) => {
    await use(new TestData(request));
  },

  mobileLayout: async ({ viewport }, use) => {
    await use((viewport?.width ?? Infinity) < MOBILE_VIEWPORT_WIDTH_BREAKPOINT);
  },

  app: async ({ page, mobileLayout }, use) => {
    await page.addInitScript(() => {
      // The app's own test hook: with this set it puts authService on window.
      window.Cypress = { exposedFor: "playwright" };
    });
    const password = process.env.SEED_DEFAULT_USER_PASSWORD;
    if (!password) throw new Error("SEED_DEFAULT_USER_PASSWORD is not set (it is in .env)");
    await use(new AppActions(page, mobileLayout, password));
  },
});

export { expect };
