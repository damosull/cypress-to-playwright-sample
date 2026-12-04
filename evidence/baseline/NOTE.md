# The baseline was run twice

The first baseline (commit `5d743d4`, 20 runs, 200 of 200 test runs passed) ran both of its
Cypress configurations at 1280 x 1000. `sample/run-cypress.mjs` passed the mobile viewport as a
top-level override, and `cypress.config.ts` sets the viewport inside its `e2e` block, which wins.
So its "electron-mobile" half was a second desktop run, not a mobile one.

The mistake was found after the move, while checking the stability runs. It was fixed in commit
`014a446`: the override now goes under `e2e`, as upstream's own `cypress:run:mobile` passes it, and
each result records the viewport Cypress actually ran at (`viewportSize`) and fails a run at the
wrong size.

The baseline in this folder is the second run, made with the fix. Between the two runs neither the
five Cypress tests nor the app changed (`git diff 5d743d4 HEAD -- cypress/tests/sample src backend`
shows only a corrected header comment in `notifications-like.spec.ts`), so it is still the
Cypress tests as they were before the move. The first run's files stay in git history at
`5d743d4`.
