# Estimate: moving the rest of the suite

What the whole upstream Cypress suite holds, and how many working days moving the rest would take
at the pace measured on the five tests here. Days only.

These are the days of moving work alone. A paid move also runs both suites in your CI until the old
one can go (optional, then required, then removed), leaves the conventions where your AI tool reads
them, and is not passed, not paid. Its price is set by the size of the suite, after a QA health
check.

## What the suite holds

Counted by [sample/count-upstream.mjs](sample/count-upstream.mjs) into
[evidence/upstream-counts.json](evidence/upstream-counts.json), from upstream's files at
`0729f68`. "Tests" are `it()` blocks in the source; the UI files generate some tests in loops, so
they run 58 tests ([evidence/upstream-ui/](evidence/upstream-ui/): one full run on Electron, 58 of
58 passed in 66 s).

| Group                                             | Spec files | Tests                | What they lean on                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------- | ---------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI, `cypress/tests/ui`                            | 7          | 45 in source, 58 run | 32 `cy.intercept`, 63 alias waits, 12 `loginByXstate`, 11 `switchUserByXstate`, 4 `createTransaction`, 2 each of `setTransactionAmountRange` & `pickDateRange` (React internals), 15 `isMobile()` branches, 19 forced clicks, 93 Percy snapshots, 20 `cy.database`, 7 `cy.task("db:seed")`, 1 fixture |
| API, `cypress/tests/api`                          | 9          | 44                   | 52 `cy.request`, 20 `cy.database`, 9 `cy.task("db:seed")`                                                                                                                                                                                                                                             |
| Auth providers, `cypress/tests/ui-auth-providers` | 4          | 12                   | Auth0, Okta, Cognito & Google sign-in through each provider's own page, 6 `cy.task` calls for credentials, 4 intercepts                                                                                                                                                                               |
| Demo, `cypress/tests/demo`                        | 1          | 2                    | A Cypress Studio demonstration                                                                                                                                                                                                                                                                        |
| Component, `src/**/*.cy.tsx`                      | 5          | 10                   | Cypress component testing: 4 intercepts, 4 fixtures                                                                                                                                                                                                                                                   |
| **All**                                           | **26**     | **113 in source**    |                                                                                                                                                                                                                                                                                                       |

Custom commands: 15 in `cypress/support/commands.ts`, 5 more for the auth providers, 1 for
component mounting. `cy.task` handlers in `cypress.config.ts`: `db:seed`, `filter:database`,
`find:database` and four credential look-ups, plus the code-coverage task.

Pipelines upstream, before this repo removed them (README.md says why): GitHub Actions, four UI
jobs (Chrome, Chrome mobile, Firefox, Firefox mobile) of five parallel containers each, recording
to Cypress Cloud; CircleCI, parallelism 5, recording to Cypress Cloud with Percy; and three
issue-triage workflows.

## The measured pace

From [TIMES.md](TIMES.md): 45 minutes of per-test work for the five tests (choosing, break
patches, the move, first runs & fixes, the ledger, the reviews & their fixes), about 9
minutes a test; 61 minutes of shared set-up. The machine time for 20-run evidence runs
unattended and is not counted.

These five were chosen to cover the UI suite's hard patterns (METHOD.md), so using their pace for
every other test errs long. A working day below is six hours of focused work.

## Days

| Work                                            | Basis                                                           | Days  |
| ----------------------------------------------- | --------------------------------------------------------------- | ----- |
| The other 53 UI tests                           | 53 x 9 min                                                      | 1.5   |
| The 44 API tests                                | 44 x 9 min; `cy.request` maps to Playwright's `request` fixture | 1.5   |
| The 12 auth-provider tests & 2 demo tests       | 14 x 9 min                                                      | 0.5   |
| Shared set-up for the API & auth-provider tests | twice the measured shared set-up                                | 0.5   |
| **Total**                                       |                                                                 | **4** |

Each line is rounded up to the half day; unrounded, the total is 3.1 days. Shared set-up is
counted twice because the API & auth-provider tests need set-up the UI tests did not: a request
fixture with its own seeding & lookups, and sign-in through four providers' test tenants.

Not in the days, because nothing here measured them:

- **Component tests (10).** Playwright's component testing is stable in 1.65.2, the version pinned
  here: it is part of `@playwright/test`, and the old experimental packages are gone
  ([playwright.dev/docs/test-components](https://playwright.dev/docs/test-components)). So these
  can move to Playwright with the rest, and the team no longer needs Cypress for them. They are
  still not in the days: no component test was moved here, so there is no measured pace for them,
  and Playwright's model (stories mounted from a gallery) differs from `cy.mount` enough that the
  end-to-end pace does not carry across.
- **Auth-provider accounts.** The 12 tests need test tenants at Auth0, Okta, Cognito and Google.
- **The team's own review** of each moved test, and their CI changes (below).
- **Visual checks.** The 93 Percy snapshots need Cypress's own Percy token; a team on Percy keeps
  them with @percy/playwright, or moves to Playwright's toHaveScreenshot, which is its own piece of
  work.

How the move would end in CI, one test at a time, is in README.md, "How a real move ends".
