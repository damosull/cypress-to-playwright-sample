# AGENTS.md

Conventions for the Playwright suite in `playwright/`, for anyone (person or coding agent) adding a
test or moving another one from `cypress/`. METHOD.md is the method; LEDGER.md is the record of
each move. The app itself is Cypress's Real World App, unchanged (README.upstream.md).

## Run it

```bash
yarn install                       # Node 22 (.nvmrc)
npx playwright install chromium firefox webkit
sample/stack.sh start              # builds the app, serves it on :3000 (web) and :3001 (API)
npx playwright test -c playwright  # all four projects
npx playwright test -c playwright --project=chromium notifications   # one project, one file
npx playwright test -c playwright/app-bugs.config.ts   # live checks on app bugs, not the five
sample/stack.sh stop
```

Without `sample/stack.sh`, the config's `webServer` builds and starts the app itself.
`npx tsc --noEmit -p playwright` type-checks the suite; `npx eslint playwright` (with
eslint-plugin-playwright's recommended config, and `@typescript-eslint/no-floating-promises`, so an
unawaited Playwright call is an error) and `npx prettier --check playwright` must pass too. CI runs the first two before the tests.

## Layout

- `playwright/playwright.config.ts`: one worker, `retries: 0`, `testIdAttribute: "data-test"`,
  projects `chromium`, `firefox`, `webkit` (1280x1000) and `mobile-chromium` (375x667).
- `playwright/support/fixtures.ts`: import `test` and `expect` from here, never from
  `@playwright/test`. Fixtures: `seed` and `freshApiResponses` (automatic), `testData`,
  `mobileLayout`, `app`.
- `playwright/support/api.ts`: `waitForApi`, `waitForGraphQL`, `resultsOf`, `TestData`.
- `playwright/support/app.ts`: the XState shortcuts (`loginByXstate`, `switchUserByXstate`,
  `createTransaction`) and `signInThroughForm`.
- `playwright/support/selectors.ts`: `bySelLike` (partial `data-test` match) and `inputIn`.
- `playwright/support/layout.ts`: the steps that differ between the desktop and mobile layouts
  (`openSidenavOnMobile`, `closeAmountRangeFilter`).
- `playwright/tests/<name>.spec.ts`: one file per moved test, named as its Cypress copy in
  `cypress/tests/sample/`.
- `playwright/app-bugs/`: live checks on app bugs found while moving, run from
  `playwright/app-bugs.config.ts` (the three desktop projects) so they stay out of the moved
  tests' runs and counts. Each expects the working behaviour and calls `test.fail()` once the page
  is in the state the bug needs, so it turns red when the bug is fixed.

## Rules

- **Fresh data.** Every test starts from `POST /testData/seed` (the `seed` fixture). Never depend
  on what another test left behind. Tests run one at a time because the app has one backend and
  one JSON database; README.md, "Running in parallel", says what parallel runs would need.
- **Selectors.** `page.getByTestId(x)` for `data-test="x"`; `bySelLike(scope, x)` only where the
  Cypress test used `getBySelLike`. Fill the `input` inside a Material UI field with
  `inputIn(field)`: the `data-test` is on the wrapper.
- **Waiting.** Start `waitForApi(...)` or `waitForGraphQL(...)` before the action that sends the
  request, then await it after. Never `waitForTimeout`, never a fixed sleep. Assert on the
  response (status, `errors` in a GraphQL body) where the Cypress test only waited.
- **Assertions.** Web-first (`await expect(locator).toHave...`), which retry until the page
  settles. For "does not exist" use `toHaveCount(0)`, and only after an assertion that proves the
  page has rendered the data in question; an absence check passes at once.
  Guard loops over response data with a check that the list is not empty.
- **No `force`.** Playwright's actionability checks stay on. If a click needs `force`, the ledger
  must say why; none of the five does.
- **Shortcuts.** The XState shortcuts are for set-up only (logging in, switching user, creating a
  transaction another test step acts on). Drive the real UI for whatever the test is about. The
  `app` fixture sets `window.Cypress` before the app loads because that is the app's test hook
  for exposing `authService`; a real move would rename that hook in the app.
- **Mobile.** Branch on the `mobileLayout` fixture (viewport narrower than 414, as Cypress's
  `isMobile()`), not on Playwright's `isMobile` option. The branch goes in a helper in
  `support/layout.ts`, not in the test, so tests hold no conditionals (the plugin's
  `no-conditional-in-test`).
- **Types.** No `any`. Narrow `unknown`, or use the app's own types from `src/models`.

## Moving another test

1. Copy the Cypress test into `cypress/tests/sample/` unchanged (header comment with its upstream
   lines) and run it with retries off until it is green and stable.
2. Write the Playwright test under the same file name, following the rules above.
3. Add its section to LEDGER.md: every Cypress step and assertion, in order, beside its
   Playwright line, marked moved, moved and made stricter, covered at a cheaper layer, or
   dropped and flagged, with the line-by-line-conversion column filled in.
4. Have it reviewed against the ledger by a reviewer who reads only the two tests, METHOD.md and
   LEDGER.md (`evidence/reviews/`), and fix what it finds.
5. Prove it guards something: a patch in `breaks/` that breaks the app (not the test), run with
   `sample/run-breaks.sh`; both suites must fail on the guarding assertion, and pass again once
   the patch is reverted. Record the guard lines in `sample/guards.json`.
6. Run `sample/repeat.sh playwright 20 <dir>`: 20 of 20 in every project, or it is not done.
