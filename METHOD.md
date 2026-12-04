# Method

Not affiliated with or endorsed by Cypress.io.

This is the whole method for moving five tests from Cypress's Real World App suite to Playwright.
It is committed on its own, as the first commit, before the app is copied in and before any test is
moved, so nothing in it can be tuned to the result. The break patches are committed next, also
before any Playwright test exists. Anything learned later goes in a dated note below the text, and
the text stays as it is.

## The suite

[cypress-io/cypress-realworld-app](https://github.com/cypress-io/cypress-realworld-app), MIT
licence, at commit `0729f68ac220f7cda4ad09c5693dba11d7c532c6` (7 October 2026). A payments demo:
React, XState and Material UI in front, Express with a JSON-file database (lowdb) behind,
Cypress 16.1.1 as the lockfile pins it. The app reseeds its whole database from
`data/database-seed.json` when `POST /testData/seed` is called.

## The suite's hard patterns

The patterns that make a Cypress suite slow or risky to move, as they appear in this one:

1. **Login through the app's XState service on `window`.** `cy.loginByXstate` sends `LOGIN` to
   `window.authService` instead of using the sign-in form; `cy.logoutByXstate` sends `LOGOUT`.
2. **Switching user through XState.** `cy.switchUserByXstate` logs out and back in as another
   user, then checks the side drawer, with its own mobile branch.
3. **Creating payments through XState.** `cy.createTransaction` sends `SET_USERS` and `CREATE` to
   `window.createTransactionService`, skipping the new-transaction form.
4. **The amount slider driven through React internals.** `cy.setTransactionAmountRange` reads the
   element's `__reactFiber$` key (`cy.reactComponent`) and calls the MUI slider's `onChange` prop.
5. **Seeding and lookups through `cy.task`.** `db:seed` before every test; `find:database` and
   `filter:database` read the database file through the test-data API, in the Node process.
6. **Alias waits on `cy.intercept`.** `cy.wait("@alias")`, often reading the response body,
   status code or request URL; GraphQL requests aliased by operation name.
7. **Responses changed in flight.** `req.continue((res) => ...)` rewriting a GraphQL response,
   and responses stubbed from fixture files.
8. **`cy.clock`.** `cy.pickDateRange` freezes `Date` to steer the date-range calendar.
9. **The mobile layout branch.** `isMobile()` compares the viewport width with 414 px and takes a
   different path (side drawer toggle, filter drawers). The support file also throttles every API
   response to 1 Mbps on mobile.
10. **Flows across two or more users** in one test.
11. **`{ force: true }` clicks**, which skip Cypress's actionability checks.
12. **Percy `cy.visualSnapshot`**, on almost every test.

## The rule for the five

One test from each of five different UI spec files (`cypress/tests/ui/`), chosen so that the five
together cover the most of the patterns above.

| # | Upstream test | Spec file | Patterns it covers |
| - | ------------- | --------- | ------------------ |
| 1 | should allow a visitor to sign-up, login, and logout | `auth.spec.ts:50` | the real sign-in form (`cy.login`, with its own intercepts), GraphQL alias by operation name (6), mobile branch (9), Percy (12) |
| 2 | renders an empty bank account list state with onboarding modal | `bankaccounts.spec.ts:157` | XState login (1), `find:database` (5), GraphQL response rewritten in flight (7), one alias waited twice (6), Percy (12) |
| 3 | submits a transaction request and accepts the request for the receiver | `new-transaction.spec.ts:202` | XState login (1), XState user switch twice (2), XState payment (3), `filter:database` (5), alias wait on a status code (6), mobile branch (9), two users, switching twice (10), forced click (11), Percy (12) |
| 4 | User A likes a transaction of User B; User B gets notification that User A liked transaction | `notifications.spec.ts:29` | XState login (1), XState user switch (2), `find:` and `filter:database` (5), alias waits that read the response body and an alias of a value (6), two users (10), forced click (11), Percy (12) |
| 5 | filters public transaction feed by amount range | `transaction-feeds.spec.ts:318` | XState login (1), the React-internals slider (4), `filter:database` (5), alias waits that read the request URL and compare a stored response with `deep.equal` (6), mobile branch with drawers (9), forced clicks (11), Percy (12) |

Why each:

1. **Sign-up, login & logout** is the only one of the five that signs in through the real form and
   the only flow a new user sees first: sign-up, onboarding with a bank account, the feed, logout.
   It guards the onboarding dialog that every new account goes through.
2. **Empty bank-account list** is the one that rewrites a live response: the bank-account list
   query passes through to the real server and comes back emptied. That pattern needs a different
   tool in Playwright (`route.fetch` and `route.fulfill`), so it is the one to show.
3. **Request & accept** carries the most shortcuts in one test: a payment request created through
   XState, two user switches, a forced click and the mobile drawer, around a real check that money
   moves when a request is accepted.
4. **Like & notify** checks something only a second user can see, reads counts out of response
   bodies, and keeps an alias of a value across a user switch.
5. **Amount-range filter** has the slider driven through React's internals, which no line-by-line
   conversion can carry, and a mobile branch with different drawers. It is the hardest test in the
   suite to move.

Patterns the five leave out:

- **`cy.clock` (8)** is used only by the date-range tests in `transaction-feeds.spec.ts`, the
  same file as test 5. The one-test-per-file rule means one of the two goes, and the amount slider
  is harder: Playwright has a direct `page.clock` for the date range, and nothing direct for the
  React internals.
- **Fixture-stubbed responses (7, second half)** are also only in `transaction-feeds.spec.ts`.
- `cy.getCookie`, feed pagination through `window[service].send("FETCH")`, the API specs
  (`cy.request`), the component tests and the auth-provider specs (they need Auth0, Okta, Cognito
  or Google accounts) are counted in ESTIMATE.md, not moved here.

The five run in Cypress from `cypress/tests/sample/`: each file is the upstream spec file's
describe block, its hooks and that one test, copied verbatim, with the source line ranges in a
header comment. The only edit is in test 5's file, where upstream generates the test in a loop over
three feeds; the copy runs the loop for the public feed only. `cypress/tests/ui/` stays exactly as
upstream has it.

## The breaks

For each of the five, a patch to the app (never to a test) that breaks the feature the test guards,
while the app still renders and works otherwise. They are in `breaks/`, one file each, written
before any test is moved and committed before any Playwright test exists. Each was checked by hand
against its Cypress test before this commit (Cypress 16.1.1 on Electron, desktop viewport): each
failed on the line named below.

| Patch | What it breaks | The Cypress assertion that guards it |
| ----- | -------------- | ------------------------------------ |
| `01-signup-onboarding-does-not-finish.patch` | `src/containers/UserOnboardingContainer.tsx`: creating the bank account in onboarding no longer moves the dialog on. The account is saved; the dialog stays on "Create Bank Account". | `auth.spec.ts:94`, dialog title should contain "Finished" |
| `02-bank-accounts-empty-state-missing.patch` | `src/components/BankAccountList.tsx`: an empty list renders an empty list element instead of the "No Bank Accounts" empty state. | `bankaccounts.spec.ts:173`, `bankaccount-list` should not exist |
| `03-accepted-request-not-credited.patch` | `backend/database.ts`, `updateTransactionById`: accepting a request debits the payer but never credits the requester. | `new-transaction.spec.ts:250`, the requester's balance should contain the credited amount |
| `04-like-does-not-notify-sender.patch` | `backend/database.ts`, `createLikes`: a like no longer notifies the transaction's sender. | `notifications.spec.ts:68`, the sender's notification list should have 9 items |
| `05-amount-filter-ignores-minimum.patch` | `backend/database.ts`, `transactionsWithinAmountRange`: the server ignores the minimum of the amount range. The slider and its label still show $200 - $800. | `transaction-feeds.spec.ts:344`, every amount should be within the range |

## What counts

- **Retries 0, in both suites.** Upstream sets `retries.runMode: 2`; this copy sets it to 0 in
  `cypress.config.ts`. Playwright's config sets `retries: 0`.
- **A run fails** if any test fails, times out or is skipped, or if fewer tests ran than expected
  (five per configuration).
- **A break counts as caught** only when the test fails on the assertion that guards that feature.
  The failing line is recorded for each suite and each configuration. A setup error, a wait for a
  request that never comes, or a test time-out does not count. An assertion that retries until its
  own time limit and then fails (Cypress's "Timed out retrying" on a `should`, Playwright's
  `expect` time-out) is a failure on that assertion and counts.
- **The guarding assertion in Playwright** is the moved line beside the Cypress line in the table
  above, as LEDGER.md pairs them.

## How the tests run

- **One at a time, from a fresh seed.** The app keeps all data in one file that the seed route
  resets, so both suites run one test at a time (Cypress runs specs in series; Playwright runs with
  one worker) and every test reseeds first: Cypress through `cy.task("db:seed")`, as upstream does;
  Playwright through `POST /testData/seed` in a fixture.
- **The app** is built and served as upstream's CI does it: `yarn build:ci`, then
  `yarn start:ci` (the built frontend on port 3000, the API on 3001).
- **Cypress configurations:** desktop (1280 x 1000, upstream's config) and mobile (375 x 667,
  upstream's mobile override, which also turns on the 1 Mbps throttle), on Chrome and Firefox, as
  upstream's workflow does. In CI these are the browsers in upstream's own image,
  `cypress/browsers:22.20.0` (Chrome 141.0.7390.107, Firefox 144.0). On the Mac, Cypress runs on
  its bundled Electron, desktop and mobile: Cypress 16.1.1, as upstream's lockfile pins it, fails to
  open the Mac's Chrome 158 before any test starts ("* is not a valid URL"), and the Mac has no
  Firefox. Upgrading Cypress would change the suite being moved, so it stays at 16.1.1.
- **Playwright projects:** Chromium, Firefox and WebKit at 1280 x 1000, and a mobile-size Chromium
  project at 375 x 667, so the mobile branches are tested. Browser builds are the ones the lockfile's
  Playwright version pins.

## Moving a test

- Port what each test checks, not how Cypress did it. Custom commands become fixtures;
  `testIdAttribute` is `data-test`; `getBySelLike` (a partial match on `data-test`) gets its own
  locator helper, not `getByTestId`.
- Alias waits become waits on the specific response the test needs (`page.waitForResponse`,
  started before the action that causes it). No fixed waits.
- Web-first assertions. No `{ force: true }` unless the ledger says why.
- The XState and React-internals shortcuts are decided test by test, with the reason in the
  ledger: drive the real UI where that keeps the test stable and fast; keep the shortcut
  (`page.evaluate` on the same `window` service) where Cypress used it to set up state rather than
  to test it.
- Each moved test is then read by a fresh AI reviewer (Claude Opus, in its own session) given only
  the Cypress test, the Playwright test, this file and the ledger. It checks that nothing the
  Cypress test checked is lost without a flag, that there are no fixed waits, and that no assertion
  can't fail. What it finds is fixed, and its findings are kept in `evidence/reviews/`.

## The ledger

LEDGER.md takes each of the five tests step by step: every Cypress step and assertion in order,
beside the Playwright line that replaces it, and a column for what a line-by-line conversion would
carry across. Each Cypress line is marked one of:

- **moved**: the Playwright line checks or does the same thing.
- **moved and made stricter**: the Playwright line checks the same thing and more, or closes a
  way the Cypress line could pass without the feature working. The ledger says how.
- **covered at a cheaper layer**: the check is kept, but somewhere cheaper than the browser (an
  API call in the test, a fixture, the seed). The ledger says where.
- **dropped and flagged**: not carried over, with the reason. Nothing is dropped without a line in
  the ledger.

Percy `cy.visualSnapshot` lines are dropped and flagged with: "needs a Percy account and token;
without one it checks nothing. Playwright's toHaveScreenshot is the equivalent for a team that uses
visual checks."

## Evidence

- **Baseline, before the move:** the five Cypress tests as they are, retries 0, 20 runs on the
  Mac, every configuration the Mac can run, each test from a fresh seed. Every result is recorded.
  A Cypress test that flakes is reported, never fixed or hidden.
- **Stability, after the move:** each suite 20 runs on the Mac at the final commit, every
  configuration and project above, retries 0, results saved as JSON or JUnit under
  `evidence/local/` with the commit SHA and the versions. One run is the five tests once in every
  configuration of that suite. A test that starts and fails counts as a failure, with its cause
  recorded. Only a run in which no test started (the app failing to start) is run again, with the
  reason recorded.
- **Breaks:** for each patch, both suites in every configuration against the broken app; both must
  fail on the guarding assertion, with the line recorded. Then the patch is reverted and both pass.
  Saved under `evidence/breaks/`.
- **CI:** one GitHub Actions workflow runs both suites (Cypress on Chrome and Firefox, desktop and
  mobile; Playwright's four projects). While the repository is private it runs once, to prove the
  workflow works. The 20-run CI evidence comes later, from the public repository.
- **Timings:** per test and per suite, as the reporters measure them, and the time this job took,
  shared setup apart from per-test work, kept in TIMES.md as it goes.
