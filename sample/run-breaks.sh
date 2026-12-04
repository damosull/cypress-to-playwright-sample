#!/usr/bin/env bash
# For each patch in breaks/: apply it, rebuild and restart the app, run both suites in every
# configuration, revert it, rebuild and restart, and run both suites again (they must pass).
#
#   sample/run-breaks.sh evidence/breaks            # all five
#   sample/run-breaks.sh evidence/breaks 03         # one, by number
#
# Results: <out>/<patch>/broken/{cypress-<config>,playwright}/ and <out>/<patch>/reverted/...
# The working tree must have no other changes to the app. Stops if a patch fails to revert.
set -uo pipefail
cd "$(dirname "$0")/.."

out=${1:?output directory}
only=${2:-}
configs=${CYPRESS_CONFIGS:-"electron:desktop electron:mobile"}
mkdir -p "$out"
sample/versions.sh > "$out/versions.json"

both_suites() { # $1 = dir
  local dir=$1
  for c in $configs; do
    node sample/run-cypress.mjs --browser "${c%%:*}" --viewport "${c##*:}" --out "$dir/cypress-${c%%:*}-${c##*:}"
  done
  mkdir -p "$dir/playwright"
  PLAYWRIGHT_JSON_OUTPUT_NAME="$dir/playwright/results.json" PLAYWRIGHT_JUNIT_OUTPUT_NAME="$dir/playwright/junit.xml" \
    npx playwright test -c playwright --reporter=list,json,junit > "$dir/playwright/output.txt" 2>&1
  echo "playwright: $(grep -E '^\s+[0-9]+ (passed|failed)' "$dir/playwright/output.txt" | tr -s ' ' | tr '\n' ' ')"
}

for patch in breaks/*.patch; do
  name=$(basename "$patch" .patch)
  [ -n "$only" ] && [[ "$name" != "$only"* ]] && continue
  echo "== $name: broken ($(date '+%H:%M:%S'))"
  git apply "$patch" || { echo "cannot apply $patch" >&2; exit 1; }
  sample/stack.sh restart
  both_suites "$out/$name/broken"
  git apply -R "$patch" || { echo "cannot revert $patch: stop" >&2; exit 1; }
  echo "== $name: reverted ($(date '+%H:%M:%S'))"
  sample/stack.sh restart
  both_suites "$out/$name/reverted"
done
