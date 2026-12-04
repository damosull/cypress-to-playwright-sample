#!/usr/bin/env bash
# Prints the versions behind a set of results as JSON: commit, machine, Node, Yarn, Cypress and
# its Electron, Playwright and its browsers. Usage: sample/versions.sh > <dir>/versions.json
set -euo pipefail
cd "$(dirname "$0")/.."

cypress_info=$(npx cypress version 2>/dev/null || true)
pw_version=$(npx --no-install playwright --version 2>/dev/null | awk '{print $2}' || true)

node - "$cypress_info" "$pw_version" <<'EOF'
const { execSync } = require("node:child_process");
const os = require("node:os");
const [cypressInfo, pwVersion] = process.argv.slice(2);
const sh = (cmd) => { try { return execSync(cmd, { encoding: "utf8" }).trim(); } catch { return null; } };
const pick = (label) => (cypressInfo.match(new RegExp(`${label}:\\s*(\\S+)`)) || [])[1] || null;
let playwrightBrowsers = null;
try {
  const { chromium, firefox, webkit } = require("@playwright/test");
  playwrightBrowsers = Object.fromEntries(
    [["chromium", chromium], ["firefox", firefox], ["webkit", webkit]].map(([name, type]) => [name, type.executablePath()])
  );
} catch {}
const out = {
  commit: sh("git rev-parse HEAD"),
  dirtyFiles: sh("git status --porcelain --untracked-files=no") || "",
  recordedAt: new Date().toISOString(),
  machine: `${sh("sysctl -n machdep.cpu.brand_string") || os.cpus()[0].model}, ${Math.round(os.totalmem() / 2 ** 30)} GB`,
  os: `${sh("sw_vers -productName") || os.type()} ${sh("sw_vers -productVersion") || os.release()}`,
  node: process.version,
  yarn: sh("yarn --version"),
  cypress: pick("Cypress package version"),
  cypressElectron: pick("Electron version"),
  playwright: pwVersion || null,
  playwrightBrowserExecutables: playwrightBrowsers,
};
console.log(JSON.stringify(out, null, 2));
EOF
