// Counts what the whole upstream Cypress suite holds, for ESTIMATE.md. Reads the files as they
// are in this repo (upstream's, unchanged, apart from what README.md says was removed).
//
//   node sample/count-upstream.mjs > evidence/upstream-counts.json
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
const count = (text, re) => (text.match(re) ?? []).length;

const patterns = {
  itBlocks: /^\s*it(\.only|\.skip)?\(/gm,
  dynamicIt: /^\s*it\(`/gm,
  task: /cy\.task\(/g,
  database: /cy\.database\(/g,
  intercept: /cy\.intercept\(/g,
  aliasWait: /cy\.wait\(\s*[`"']@/g,
  request: /cy\.request\(/g,
  fixture: /cy\.fixture\(|fixture:\s*["']/g,
  clock: /cy\.clock\(|cy\.tick\(/g,
  loginByXstate: /cy\.loginByXstate\(/g,
  switchUserByXstate: /cy\.switchUserByXstate\(/g,
  createTransaction: /cy\.createTransaction\(/g,
  setTransactionAmountRange: /cy\.setTransactionAmountRange\(/g,
  pickDateRange: /cy\.pickDateRange\(/g,
  isMobile: /isMobile\(\)/g,
  force: /force:\s*true/g,
  visualSnapshot: /cy\.visualSnapshot\(/g,
};

const groups = {
  ui: "cypress/tests/ui",
  api: "cypress/tests/api",
  "auth-providers": "cypress/tests/ui-auth-providers",
  demo: "cypress/tests/demo",
  component: "src",
};

const result = { groups: {}, commands: {}, pipelines: {} };
for (const [name, dir] of Object.entries(groups)) {
  const files = walk(dir).filter((f) =>
    name === "component" ? /\.cy\.tsx?$/.test(f) : /\.spec\.ts$/.test(f)
  );
  const totals = { specs: files.length, perSpec: {} };
  for (const key of Object.keys(patterns)) totals[key] = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    const mine = {};
    for (const [key, re] of Object.entries(patterns)) {
      mine[key] = count(text, re);
      totals[key] += mine[key];
    }
    totals.perSpec[path.relative(".", f)] = {
      itBlocks: mine.itBlocks,
      lines: text.split("\n").length,
    };
  }
  result.groups[name] = totals;
}

const commandFiles = [
  "cypress/support/commands.ts",
  ...walk("cypress/support").filter((f) => f !== "cypress/support/commands.ts"),
];
for (const f of commandFiles) {
  const n = count(fs.readFileSync(f, "utf8"), /Cypress\.Commands\.(add|overwrite)\(/g);
  if (n) result.commands[f] = n;
}
const configText = fs.readFileSync("cypress.config.ts", "utf8");
const taskBlock = configText.slice(configText.indexOf('on("task", {'));
result.cyTaskNames = [
  ...taskBlock
    .slice(0, taskBlock.indexOf("\n      });"))
    .matchAll(/^\s{8}(?:async\s+)?"?([\w:]+)"?\(/gm),
].map((m) => m[1]);

// Upstream's pipelines, read from the import commit (README.md says why this repo removed them).
const importCommit = "49cc839";
const show = (file) => execSync(`git show ${importCommit}:${file}`, { encoding: "utf8" });
const gha = show(".github/workflows/main.yml");
result.pipelines = {
  importCommit,
  "github-actions main.yml": {
    testJobs: [...gha.matchAll(/^  (ui-[\w-]+|component-[\w-]+|api-[\w-]+):/gm)].map((m) => m[1]),
    containersPerJob: [...gha.matchAll(/containers: \[([\d, ]+)\]/g)].map(
      (m) => m[1].split(",").length
    ),
    recordsToCypressCloud: /record: true/.test(gha),
  },
  "circleci config.yml": {
    present: true,
    parallelism: Number((show(".circleci/config.yml").match(/parallelism: (\d+)/) ?? [])[1]),
    recordsToCypressCloud: /--record/.test(show(".circleci/config.yml")),
    percy: /percy exec/.test(show(".circleci/config.yml")),
  },
  otherWorkflows: [
    "add_issue_to_triage_board.yml",
    "merge-develop-into-flake-demo.yml",
    "triage_new_comment_workflow.yml",
  ],
};
fs.writeFileSync(1, JSON.stringify(result, null, 2) + "\n");
