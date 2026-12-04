// Runs the five Cypress tests once in one configuration and saves the results.
//
//   node sample/run-cypress.mjs --browser electron --viewport desktop --out evidence/.../cypress-electron-desktop
//
// Writes <out>/results.json (one entry per test: spec, title, state, duration, the error and the
// spec line it failed on) and <out>/junit-*.xml. Exits 1 unless exactly five tests ran and all
// five passed: a failure, a skip or a missing test fails the run (METHOD.md, "What counts").
import cypress from "cypress";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(" ")
    .split("--")
    .filter(Boolean)
    .map((pair) => pair.trim().split(/\s+/))
);
const browser = args.browser ?? "electron";
const viewport = args.viewport ?? "desktop";
const out = args.out;
const spec = args.spec ?? "cypress/tests/sample/*.spec.ts";
const expected = Number(args.expected ?? 5); // 0: any number of tests, all of which must pass
if (!out) {
  console.error("run-cypress.mjs: --out is required");
  process.exit(2);
}
fs.mkdirSync(out, { recursive: true });

// The override must sit under "e2e": cypress.config.ts sets the viewport in its e2e block, which
// wins over a top-level override. Upstream's cypress:run:mobile passes it the same way.
const viewports = {
  desktop: {}, // upstream's config: 1280 x 1000
  mobile: { e2e: { viewportWidth: 375, viewportHeight: 667 } }, // upstream's cypress:run:mobile
};
const expectedSize = { desktop: "1280x1000", mobile: "375x667" };

const startedAt = new Date().toISOString();
const result = await cypress.run({
  browser,
  spec,
  config: viewports[viewport],
  reporter: "junit",
  reporterOptions: { mochaFile: path.join(out, "junit-[hash].xml") },
  quiet: true,
});

if (result.status === "failed") {
  // Cypress itself could not run (no test started). Recorded as such, never as a test failure.
  fs.writeFileSync(
    path.join(out, "results.json"),
    JSON.stringify(
      { suite: "cypress", browser, viewport, startedAt, infrastructureFailure: result.message },
      null,
      2
    )
  );
  console.error(`run-cypress.mjs: Cypress could not run: ${result.message}`);
  process.exit(3);
}

const failingLine = (error) => {
  if (!error) return null;
  const match = error.match(/cypress\/tests\/sample\/([\w.-]+\.spec\.ts):(\d+):\d+/);
  return match ? `${match[1]}:${match[2]}` : null;
};

const tests = result.runs.flatMap((run) =>
  run.tests.map((test) => ({
    spec: path.basename(run.spec.relative),
    title: test.title.join(" > "),
    state: test.state,
    durationMs: test.duration ?? null,
    error: test.displayError ? test.displayError.split("\n").slice(0, 6).join("\n") : null,
    failedAt: failingLine(test.displayError),
  }))
);

const summary = {
  suite: "cypress",
  browser,
  browserVersion: result.browserVersion,
  viewport,
  // The size Cypress ran at, from its resolved config, not the size this script asked for.
  viewportSize: `${result.config.viewportWidth}x${result.config.viewportHeight}`,
  cypressVersion: result.cypressVersion,
  startedAt,
  endedAt: new Date().toISOString(),
  wallMs: result.totalDuration,
  expected,
  passed: tests.filter((t) => t.state === "passed").length,
  failed: tests.filter((t) => t.state === "failed").length,
  other: tests.filter((t) => !["passed", "failed"].includes(t.state)).length,
  tests,
};
summary.viewportAsExpected = summary.viewportSize === expectedSize[viewport];
summary.ok =
  summary.viewportAsExpected &&
  (expected === 0
    ? tests.length > 0 && summary.passed === tests.length
    : summary.passed === expected && tests.length === expected);
fs.writeFileSync(path.join(out, "results.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(
  `cypress ${browser} ${viewport}: ${summary.passed}/${expected || tests.length} passed` +
    (summary.viewportAsExpected
      ? ""
      : `, ran at ${summary.viewportSize}, not ${expectedSize[viewport]}`) +
    (summary.ok
      ? ""
      : `, failed: ${tests
          .filter((t) => t.state !== "passed")
          .map((t) => `${t.spec} (${t.failedAt ?? t.state})`)
          .join(", ")}`)
);
process.exit(summary.ok ? 0 : 1);
