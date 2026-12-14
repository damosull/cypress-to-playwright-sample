# Two runs of the breaks

Each break folder holds a Cypress half and a Playwright half, from two runs of
`sample/run-breaks.sh`:

- **Cypress** (`cypress-electron-*`), at commit `48af4ad`, versions in
  [versions.json](versions.json). The Cypress tests have not changed since, so these stand.
- **Playwright** (`playwright/`), re-run at commit `ec6f246` (its tests as at `4673899`) after
  three Playwright tests changed (tests 1, 3 and 5 moved their mobile-layout branches into
  `playwright/support/layout.ts` for eslint-plugin-playwright), versions in
  [versions-playwright.json](versions-playwright.json). Run with `CYPRESS_CONFIGS=" "`, so only
  the Playwright suite ran; its `dirtyFiles` are the Playwright 20-run evidence, recorded just
  before and not yet committed.

Both: each break failed exactly its one target test, on its guarding line, in every configuration,
and both suites passed in full with the patch reverted ([../SUMMARY.md](../SUMMARY.md)).
