# Two runs of the breaks

Each break folder holds a Cypress half and a Playwright half, from two runs of
`sample/run-breaks.sh`:

- **Cypress** (`cypress-electron-*`), at commit `48af4ad`, versions in
  [versions.json](versions.json). The Cypress tests have not changed since, so these stand.
- **Playwright** (`playwright/`), re-run at commit `64a3057` after two Playwright tests changed
  (tests 3 and 5 check the selected tab by `aria-selected`), versions in
  [versions-playwright.json](versions-playwright.json). Run with `CYPRESS_CONFIGS=" "`, so only
  the Playwright suite ran; its `dirtyFiles` are the Playwright 20-run evidence, recorded just
  before and not yet committed.

Both: each break failed exactly its one target test, on its guarding line, in every configuration,
and both suites passed in full with the patch reverted ([../SUMMARY.md](../SUMMARY.md)).
