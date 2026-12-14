// Reads every result under evidence/ and writes evidence/summary.json and evidence/SUMMARY.md:
// passes per test and configuration, durations, and for each break where each suite failed.
// Every number in README.md comes from evidence/summary.json.
//
//   node sample/summarize.mjs
import fs from "node:fs";
import path from "node:path";

const root = "evidence";
const guards = JSON.parse(fs.readFileSync("sample/guards.json", "utf8"));
const specOrder = Object.values(guards).map((g) => g.spec);

const exists = (p) => fs.existsSync(p);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const dirs = (p) =>
  exists(p)
    ? fs
        .readdirSync(p)
        .filter((d) => fs.statSync(path.join(p, d)).isDirectory())
        .sort()
    : [];
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

/** One Cypress results.json (sample/run-cypress.mjs) as rows: { config, spec, status, ms, failedAt, error }. */
function cypressRows(file) {
  if (!exists(file)) {
    // No results at all (a run cut short, or still running): every test counts as missing.
    const config = path.basename(path.dirname(file)).replace(/^cypress-/, "");
    return specOrder.map((spec) => ({ config, spec, status: "missing" }));
  }
  const r = readJson(file);
  if (r.infrastructureFailure)
    return [
      {
        config: `${r.browser}-${r.viewport}`,
        spec: null,
        status: "infrastructure",
        error: r.infrastructureFailure,
      },
    ];
  const config = `${r.browser}-${r.viewport}`;
  const rows = r.tests.map((t) => ({
    config,
    spec: t.spec,
    status: t.state === "passed" ? "passed" : t.state === "failed" ? "failed" : "skipped",
    ms: t.durationMs,
    failedAt: t.failedAt,
    error: t.error ? t.error.split("\n")[0] : null,
  }));
  for (const spec of specOrder) {
    if (!rows.some((row) => row.spec === spec)) rows.push({ config, spec, status: "missing" });
  }
  return rows;
}

/** One Playwright JSON report as rows, one per test per project. */
function playwrightRows(file) {
  const report = readJson(file);
  const rows = [];
  const walk = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        const result = test.results.at(-1) ?? {};
        const error = result.errors?.[0];
        const loc = error?.location ?? result.error?.location;
        rows.push({
          config: test.projectName,
          spec: path.basename(spec.file),
          status:
            test.status === "expected"
              ? "passed"
              : test.status === "skipped"
                ? "skipped"
                : "failed",
          attempts: test.results.length,
          ms: result.duration ?? null,
          failedAt: loc ? `${path.basename(loc.file)}:${loc.line}` : null,
          error: error?.message
            ? error.message.replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0]
            : null,
        });
      }
    }
    for (const child of suite.suites ?? []) walk(child);
  };
  for (const suite of report.suites ?? []) walk(suite);
  const projects = [...new Set(rows.map((r) => r.config))];
  for (const config of projects.length
    ? projects
    : ["chromium", "firefox", "webkit", "mobile-chromium"]) {
    for (const spec of specOrder) {
      if (!rows.some((row) => row.config === config && row.spec === spec))
        rows.push({ config, spec, status: "missing" });
    }
  }
  return rows;
}

/** All rows of a set of repeated runs: dir/run-NN/... */
function repeatedRows(dir, suite) {
  const runs = dirs(dir).filter((d) => d.startsWith("run-"));
  return runs.flatMap((run) => {
    const runDir = path.join(dir, run);
    const rows =
      suite === "cypress"
        ? dirs(runDir).flatMap((cfg) => cypressRows(path.join(runDir, cfg, "results.json")))
        : exists(path.join(runDir, "results.json"))
          ? playwrightRows(path.join(runDir, "results.json"))
          : [];
    return rows.map((r) => ({ ...r, run }));
  });
}

function stability(dir, suite) {
  if (!exists(dir)) return null;
  const rows = repeatedRows(dir, suite);
  const runs = [...new Set(rows.map((r) => r.run))];
  const configs = [...new Set(rows.map((r) => r.config))];
  const cells = {};
  for (const config of configs) {
    for (const spec of specOrder) {
      const mine = rows.filter((r) => r.config === config && r.spec === spec);
      cells[`${config}|${spec}`] = {
        config,
        spec,
        runs: mine.length,
        passed: mine.filter((r) => r.status === "passed").length,
        medianMs: median(mine.filter((r) => r.status === "passed").map((r) => r.ms)),
        failures: mine
          .filter((r) => r.status !== "passed")
          .map((r) => ({ run: r.run, status: r.status, failedAt: r.failedAt, error: r.error })),
      };
    }
  }
  const versions = exists(path.join(dir, "versions.json"))
    ? readJson(path.join(dir, "versions.json"))
    : null;
  const runPassed = runs.filter((run) =>
    rows.filter((r) => r.run === run).every((r) => r.status === "passed")
  ).length;
  return {
    dir,
    suite,
    runs: runs.length,
    runsAllPassed: runPassed,
    testRuns: rows.length,
    testRunsPassed: rows.filter((r) => r.status === "passed").length,
    configs,
    cells: Object.values(cells),
    reruns: exists(path.join(dir, "reruns.txt"))
      ? fs.readFileSync(path.join(dir, "reruns.txt"), "utf8").trim().split("\n")
      : [],
    versions,
  };
}

function breaks(dir) {
  if (!exists(dir)) return null;
  return Object.entries(guards).map(([patch, guard]) => {
    const one = (state) => {
      const base = path.join(dir, patch, state);
      const cy = dirs(base)
        .filter((d) => d.startsWith("cypress-"))
        .flatMap((d) => cypressRows(path.join(base, d, "results.json")));
      const pw = exists(path.join(base, "playwright", "results.json"))
        ? playwrightRows(path.join(base, "playwright", "results.json"))
        : [];
      const pick = (rows, expectedLine) =>
        rows
          .filter((r) => r.spec === guard.spec)
          .map((r) => ({
            config: r.config,
            status: r.status,
            failedAt: r.failedAt,
            onGuard: r.status === "failed" && r.failedAt === `${guard.spec}:${expectedLine}`,
            error: r.error,
          }));
      const others = [...cy, ...pw].filter((r) => r.spec !== guard.spec);
      return {
        cypress: pick(cy, guard.cypressLine),
        playwright: pick(pw, guard.playwrightLine),
        otherTests: {
          total: others.length,
          passed: others.filter((r) => r.status === "passed").length,
        },
      };
    };
    const broken = one("broken");
    const reverted = one("reverted");
    return {
      patch,
      spec: guard.spec,
      cypressGuard: `${guard.spec}:${guard.cypressLine}`,
      playwrightGuard: `${guard.spec}:${guard.playwrightLine}`,
      broken,
      reverted,
      caughtByCypress: broken.cypress.length > 0 && broken.cypress.every((r) => r.onGuard),
      caughtByPlaywright: broken.playwright.length > 0 && broken.playwright.every((r) => r.onGuard),
      passAfterRevert:
        [...reverted.cypress, ...reverted.playwright].length > 0 &&
        [...reverted.cypress, ...reverted.playwright].every((r) => r.status === "passed"),
    };
  });
}

const summary = {
  generatedFrom: root,
  baseline: { cypress: stability(path.join(root, "baseline", "cypress"), "cypress") },
  local: {
    cypress: stability(path.join(root, "local", "cypress"), "cypress"),
    playwright: stability(path.join(root, "local", "playwright"), "playwright"),
  },
  breaks: breaks(path.join(root, "breaks")),
};
fs.writeFileSync(path.join(root, "summary.json"), JSON.stringify(summary, null, 2) + "\n");

// A readable copy of the same numbers.
const s = (x) => (x === null || x === undefined ? "-" : `${(x / 1000).toFixed(1)} s`);
const lines = [
  "# Evidence summary",
  "",
  "Generated by `node sample/summarize.mjs` from the files under `evidence/`. Do not edit.",
  "",
];
const table = (title, st) => {
  if (!st) return;
  lines.push(
    `## ${title}`,
    "",
    `${st.runs} runs, ${st.runsAllPassed} with every test passing; ${st.testRunsPassed} of ${st.testRuns} test runs passed.`
  );
  if (st.versions)
    lines.push(
      `Commit \`${st.versions.commit?.slice(0, 7)}\`, ${st.versions.machine}, ${st.versions.os}, Node ${st.versions.node}.`
    );
  if (st.reruns.length) lines.push(`Re-run for infrastructure: ${st.reruns.join("; ")}.`);
  lines.push(
    "",
    `| Test | ${st.configs.join(" | ")} |`,
    `| --- | ${st.configs.map(() => "---").join(" | ")} |`
  );
  for (const spec of specOrder) {
    lines.push(
      `| ${spec} | ${st.configs
        .map((c) => {
          const cell = st.cells.find((x) => x.config === c && x.spec === spec);
          return `${cell.passed}/${cell.runs}, median ${s(cell.medianMs)}`;
        })
        .join(" | ")} |`
    );
  }
  const failures = st.cells.flatMap((c) =>
    c.failures.map(
      (f) =>
        `- ${c.spec}, ${c.config}, ${f.run}: ${f.status} at ${f.failedAt ?? "?"}: ${f.error ?? ""}`
    )
  );
  if (failures.length) lines.push("", "Failures:", "", ...failures);
  lines.push("");
};
table(
  "Baseline: the five Cypress tests as upstream has them (re-run after the move with the mobile size fixed, tests and app unchanged: baseline/NOTE.md)",
  summary.baseline.cypress
);
table("Stability: Cypress", summary.local.cypress);
table("Stability: Playwright", summary.local.playwright);
if (summary.breaks) {
  lines.push(
    "## Breaks",
    "",
    "| Patch | Cypress guard | Caught by Cypress | Playwright guard | Caught by Playwright | Both pass after revert |",
    "| --- | --- | --- | --- | --- | --- |"
  );
  for (const b of summary.breaks) {
    const where = (rows) =>
      rows.map((r) => `${r.config}: ${r.status === "failed" ? r.failedAt : r.status}`).join("; ");
    lines.push(
      `| ${b.patch} | ${b.cypressGuard} | ${b.caughtByCypress ? "yes" : "no"} (${where(b.broken.cypress)}) | ${b.playwrightGuard} | ${b.caughtByPlaywright ? "yes" : "no"} (${where(b.broken.playwright)}) | ${b.passAfterRevert ? "yes" : "no"} |`
    );
  }
  lines.push("");
}
fs.writeFileSync(path.join(root, "SUMMARY.md"), lines.join("\n"));
console.log(lines.join("\n"));
