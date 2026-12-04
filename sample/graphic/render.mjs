// Renders the README's results picture from evidence/summary.json (run sample/summarize.mjs first).
//
//   node sample/graphic/render.mjs      -> sample/graphic/results.png
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const summary = JSON.parse(fs.readFileSync("evidence/summary.json", "utf8"));
const guards = JSON.parse(fs.readFileSync("sample/guards.json", "utf8"));
const { cypress, playwright } = summary.local;
if (!cypress || !playwright || !summary.breaks) {
  console.error("render.mjs: evidence/summary.json has no local runs or breaks yet");
  process.exit(1);
}

const labels = {
  "auth-signup-onboarding.spec.ts": "1. Sign up, onboard & sign out",
  "bankaccounts-empty-state.spec.ts": "2. Empty bank-account list",
  "new-transaction-request-accept.spec.ts": "3. Request money & accept it",
  "notifications-like.spec.ts": "4. A like notifies the sender",
  "transaction-feeds-amount-range.spec.ts": "5. Filter the feed by amount",
};
const sum = (cells, spec, key) =>
  cells.filter((c) => c.spec === spec).reduce((n, c) => n + c[key], 0);

const rows = Object.values(guards).map((guard) => {
  const b = summary.breaks.find((x) => x.spec === guard.spec);
  return {
    label: labels[guard.spec],
    cyPassed: sum(cypress.cells, guard.spec, "passed"),
    cyRuns: sum(cypress.cells, guard.spec, "runs"),
    pwPassed: sum(playwright.cells, guard.spec, "passed"),
    pwRuns: sum(playwright.cells, guard.spec, "runs"),
    cyCaught: b.caughtByCypress && b.passAfterRevert,
    cyLine: guard.cypressLine,
    pwCaught: b.caughtByPlaywright && b.passAfterRevert,
    pwLine: guard.playwrightLine,
  };
});

const v = cypress.versions;
const pv = playwright.versions;
const data = {
  rows,
  breaksCaughtByBoth: summary.breaks.filter(
    (b) => b.caughtByCypress && b.caughtByPlaywright && b.passAfterRevert
  ).length,
  testRuns: cypress.testRuns + playwright.testRuns,
  testRunsPassed: cypress.testRunsPassed + playwright.testRunsPassed,
  source:
    `<strong>20 runs a suite on ${v.machine}, ${v.os}.</strong><br>` +
    `Cypress ${v.cypress} on Electron ${v.cypressElectron}, desktop & mobile size. ` +
    `Playwright ${pv.playwright}: Chromium, Firefox, WebKit & mobile-size Chromium.`,
};

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 640 },
  deviceScaleFactor: 2,
});
await page.goto(pathToFileURL(path.join(dir, "graphic.html")).href);
await page.evaluate((d) => window.render(d), data);
await page.waitForSelector("body[data-ready]", { state: "attached" });
const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
await page.screenshot({
  path: path.join(dir, "results.png"),
  clip: { x: 0, y: 0, width: 1280, height: 640 },
});
await browser.close();
console.log(`results.png: 2560x1280, content ${scrollWidth}x${scrollHeight}`);
if (scrollHeight > 640 || scrollWidth > 1280) {
  console.error("render.mjs: the content is larger than the 1280x640 frame");
  process.exit(1);
}
