#!/usr/bin/env bash
# Runs one suite N times on this machine and saves every run's results.
#
#   sample/repeat.sh cypress 20 evidence/local/cypress
#   sample/repeat.sh playwright 20 evidence/local/playwright
#
# One run is the five tests once in every configuration of that suite (METHOD.md, "Evidence").
# Cypress configurations come from CYPRESS_CONFIGS ("browser:viewport ...", default
# "electron:desktop electron:mobile", the ones this Mac can run). Playwright runs all four projects.
# Each test reseeds the database itself. The app must already be running (sample/stack.sh start).
# A run where no test could start is run once more and the reason kept in <out>/reruns.txt.
set -uo pipefail
cd "$(dirname "$0")/.."

suite=${1:?suite: cypress or playwright}
runs=${2:?number of runs}
out=${3:?output directory}
configs=${CYPRESS_CONFIGS:-"electron:desktop electron:mobile"}
mkdir -p "$out"
sample/versions.sh > "$out/versions.json"

run_once() { # $1 = run dir
  local dir=$1 status=0
  if [ "$suite" = cypress ]; then
    for c in $configs; do
      node sample/run-cypress.mjs --browser "${c%%:*}" --viewport "${c##*:}" --out "$dir/${c%%:*}-${c##*:}"
      local s=$?
      [ $s -eq 3 ] && return 3
      [ $s -ne 0 ] && status=1
    done
  else
    mkdir -p "$dir"
    PLAYWRIGHT_JSON_OUTPUT_FILE="$dir/results.json" PLAYWRIGHT_JUNIT_OUTPUT_FILE="$dir/junit.xml" \
      npx playwright test -c playwright --reporter=list,json,junit > "$dir/output.txt" 2>&1
    status=$?
    tail -3 "$dir/output.txt"
    grep -q '"expected"' "$dir/results.json" 2>/dev/null || return 3
  fi
  return $status
}

for i in $(seq -w 1 "$runs"); do
  dir="$out/run-$i"
  rm -rf "$dir"
  echo "== $suite run $i of $runs ($(date '+%H:%M:%S'))"
  run_once "$dir"
  s=$?
  if [ $s -eq 3 ]; then
    echo "run $i: no test started; run again once" | tee -a "$out/reruns.txt"
    rm -rf "$dir"
    sample/stack.sh restart
    run_once "$dir"
    s=$?
  fi
  echo "run $i exit $s" | tee -a "$out/exit-codes.txt"
done
