# Five Cypress tests moved to Playwright

Five end-to-end tests from [Cypress's Real World App](https://github.com/cypress-io/cypress-realworld-app),
the demonstration app Cypress publishes with its own test suite, moved to Playwright & TypeScript.
Both suites sit side by side in this repository and run against the same app with retries off.
Each test was proven to guard something: a patch breaks the feature in the app, and both suites
must fail on the assertion that checks that feature. Not affiliated with or endorsed by Cypress.io.

By Damien O'Sullivan (Damo Does Things, Cork), who moves teams' Cypress suites to Playwright. [What a move of your suite involves](https://www.damodoesthings.com/playwright-test-automation#move) · [Moving your own suite starts with a QA health check](https://www.damodoesthings.com/qa-health-check)

<img src="sample/graphic/results.png" width="100%" alt="Results table. For each of the five tests: Cypress passed 40 of 40 runs and Playwright 80 of 80 on a Mac, and both suites caught its break on the guarding line (Cypress lines 67, 65, 88, 71 and 106; Playwright lines 67, 45, 77, 59 and 95).">

## Results

**Retries off in both suites, 20 runs each, and not one failure in either: the moved tests don't
trade one flaky suite for another.** Cypress ran 200 of 200 test runs (Electron, desktop & mobile)
and Playwright 400 of 400 (Chromium, Firefox, WebKit & mobile-size Chromium)
([evidence/local/](evidence/local/)).

| Test                           | Cypress runs passed | Playwright runs passed | Cypress: break caught (failing line) | Playwright: break caught (failing line) |
| ------------------------------ | ------------------- | ---------------------- | ------------------------------------ | --------------------------------------- |
| 1. Sign up, onboard & sign out | 40 of 40            | 80 of 80               | yes, line 67                         | yes, line 67                            |
| 2. Empty bank-account list     | 40 of 40            | 80 of 80               | yes, line 65                         | yes, line 45                            |
| 3. Request money & accept it   | 40 of 40            | 80 of 80               | yes, line 88                         | yes, line 77                            |
| 4. A like notifies the sender  | 40 of 40            | 80 of 80               | yes, line 71                         | yes, line 59                            |
| 5. Filter the feed by amount   | 40 of 40            | 80 of 80               | yes, line 106                        | yes, line 95                            |

Cypress: 20 runs on Electron at desktop and at mobile size. Playwright: 20 runs on each of its
four projects. Retries off in both.

Source: [evidence/SUMMARY.md](evidence/SUMMARY.md), generated from the results under
[evidence/](evidence/). All on the Mac: Apple M2 Pro, 32 GB, macOS 15.7.9, Node 22.23.2 for Cypress & 22.20.0 for Playwright; Cypress 16.1.1 on Electron 41.7.0; Playwright 1.65.2 with Chromium 159.0.8154.6, Firefox 159.0 & WebKit 27.2.

- **The Cypress baseline:** the five Cypress tests, retries off, 20 runs at desktop (1280 x 1000)
  and mobile (375 x 667) size: 20 of 20 runs with every test passing, 200 of 200 test runs
  ([evidence/baseline/](evidence/baseline/)). First run before the move; re-run after it with the
  mobile size fixed, tests and app unchanged ([NOTE.md](evidence/baseline/NOTE.md)).
- **Breaks:** each of the five patches failed exactly one test in each suite, the one it targets, on its guarding line, in both Cypress configurations and all four Playwright projects. With the patch reverted, both suites passed in full ([evidence/breaks/](evidence/breaks/); the Playwright half was re-run after three Playwright tests changed, [NOTE.md](evidence/breaks/NOTE.md)).
- **Run time,** median per test: Cypress on Electron at desktop size 0.8 s to 2.8 s, Playwright on Chromium at desktop size 0.8 s to 2.1 s. Five tests are too few to claim a speed difference.
  [TIMES.md](TIMES.md) has the numbers and how long the work took.
- **CI:** the workflow ([.github/workflows/tests.yml](.github/workflows/tests.yml)) runs Cypress on
  Chrome 141 & Firefox 144, desktop & mobile, in upstream's own browser image, and Playwright's four
  projects. 20 repeats in one run, retries off, all 101 jobs green: Cypress 400 of 400 test runs
  (100 of 100 in each of Chrome & Firefox, desktop & mobile), Playwright 400 of 400
  ([run 49404020361](https://github.com/damosull/cypress-to-playwright-sample/actions/runs/49404020361),
  [evidence/ci/](evidence/ci/RUNS.md)).
- **An app bug, found on the way:** on a freshly loaded sign-in page, a real mouse click on "Don't
  have an account? Sign Up" does not open the sign-up page: 0 of 5 tries in each of Chromium,
  Firefox & WebKit ([evidence/app-findings/](evidence/app-findings/)). The username field has
  focus; pressing the mouse on the link blurs it, a "Username is required" message appears, the
  link moves down and the mouse is released beside it. Cypress's click does not show this. A live
  check, [playwright/app-bugs/signup-link-mouse-click.spec.ts](playwright/app-bugs/signup-link-mouse-click.spec.ts),
  clicks the link with the mouse and expects sign-up to open; it is marked `test.fail()`, so it
  turns red the day the bug is fixed. It failed as expected 30 of 30 times, 10 in each engine
  ([evidence/app-findings/live-check/](evidence/app-findings/live-check/)). It runs from its own
  config and is not one of the five tests or in their counts.

## The claim

A Cypress suite can move to Playwright one test at a time without losing a check on the way, and
each moved test can be shown to catch what the old one caught. This repository shows the method
on five tests chosen to cover the suite's hard patterns, in one public suite: every Cypress step and assertion is accounted
for in a ledger, every test runs 20 times in both suites, and every test is broken on purpose to
prove it fails where it should.

## What was moved, and why these five

The rule, set in [METHOD.md](METHOD.md) before anything was moved: one test from each of five
different UI spec files, chosen so the five together cover the most of the suite's hard patterns
(logins & user switches through the app's XState services, a slider driven through React's
internals, seeding through `cy.task`, alias waits, responses rewritten in flight, mobile branches,
two-user flows, forced clicks & Percy snapshots).

| #   | Test                        | Upstream                        | Why this one                                                                             |
| --- | --------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | Sign up, onboard & sign out | `auth.spec.ts:50`               | The only one that signs in through the real form; the first thing every new user sees.   |
| 2   | Empty bank-account list     | `bankaccounts.spec.ts:157`      | Rewrites a live GraphQL response, which needs a different tool in Playwright.            |
| 3   | Request money & accept it   | `new-transaction.spec.ts:202`   | The most shortcuts in one test, around a real check that money moves.                    |
| 4   | A like notifies the sender  | `notifications.spec.ts:29`      | Checks something only a second user can see; reads counts out of response bodies.        |
| 5   | Filter the feed by amount   | `transaction-feeds.spec.ts:318` | Drives the slider through React's internals, which no line-by-line conversion can carry. |

Left out, and counted in [ESTIMATE.md](ESTIMATE.md) instead: `cy.clock` (same file as test 5),
fixture-stubbed responses, and the API, component & auth-provider specs.

## How it was checked

The tests were moved with Claude Code, each checked against the ledger by an independent AI
reviewer, then the runs and breaks.

- **The method came first.** [METHOD.md](METHOD.md) is the repository's first commit, on its own;
  the five break patches are the second, before any Playwright test existed.
- **The reviews.** Each moved test was read by a fresh Claude Opus session given only the Cypress
  test, the Playwright test, METHOD.md & the ledger. It checked that nothing was lost without a
  flag, that there are no fixed waits, and that no assertion can't fail. No reviewer found anything it classed as "must fix", and every "should fix" was fixed. The reviews,
  what was done with each finding, and a second pass on the fixes are in
  [evidence/reviews/](evidence/reviews/).
- **What counts.** Retries are 0 in both suites; upstream's `retries.runMode: 2` is turned off in
  `cypress.config.ts`. A run fails if any test fails, times out or is skipped. A break counts only
  when the test fails on its guarding assertion, with the line recorded; a setup error or a
  time-out doesn't count.
- **Fresh data, one test at a time.** The app keeps everything in one JSON file, so both suites
  run one test at a time and every test reseeds first (`POST /testData/seed`).
- **The shortcuts.** Logins, user switches and the payment request in test 3 still go through the
  app's XState services, as in Cypress: they set up state, they aren't what's tested. The sign-in
  form (test 1) and the amount slider (test 5) are driven through the real UI. The app exposes its
  services only when `window.Cypress` is set, so the Playwright fixture sets that flag; a real move
  would rename the hook in the app.
- **No forced clicks, no fixed waits.** Every wait is on a specific response, started before the
  action that sends it. Assertions are web-first.
- **Browsers.** On the Mac, Cypress runs on its bundled Electron at desktop & mobile size: Cypress
  16.1.1, as upstream's lockfile pins it, can't open the Mac's Chrome 158 ("\* is not a valid URL"),
  and the Mac has no Firefox. Chrome & Firefox run in CI, in upstream's image.

### Running in parallel

Both suites run one test at a time here because the app has one backend and one data file, and
every test reseeds it. To run Playwright with several workers, each worker needs its own backend
and its own data file: start one API per worker on its own port, each pointed at its own copy of
the database, and give each worker its `baseURL` & API URL from `testInfo.workerIndex` in a
worker-scoped fixture. Seeding then resets only that worker's data. Cypress needs the same split,
done across CI machines rather than workers.

## The ledger

[LEDGER.md](LEDGER.md) takes every Cypress step and assertion in order and puts the Playwright
line beside it, with what a line-by-line conversion would carry across.

| Test                       | Cypress steps & assertions | moved  | moved and made stricter | covered at a cheaper layer | dropped and flagged | of which Percy |
| -------------------------- | -------------------------- | ------ | ----------------------- | -------------------------- | ------------------- | -------------- |
| Shared set-up              | 12                         | 9      | 0                       | 0                          | 3                   | 1              |
| 1. Sign-up, login & logout | 32                         | 20     | 5                       | 0                          | 7                   | 7              |
| 2. Empty bank-account list | 15                         | 11     | 2                       | 0                          | 2                   | 1              |
| 3. Request & accept        | 28                         | 19     | 4                       | 0                          | 5                   | 4              |
| 4. Like & notify           | 27                         | 14     | 8                       | 0                          | 5                   | 4              |
| 5. Amount-range filter     | 23                         | 10     | 6                       | 0                          | 7                   | 2              |
| **All**                    | **137**                    | **83** | **25**                  | **0**                      | **29**              | **19**         |

Counted from LEDGER.md by [sample/count-ledger.mjs](sample/count-ledger.mjs) into
[evidence/ledger-counts.json](evidence/ledger-counts.json).

Three of the lines "moved and made stricter", where the Cypress line could pass without the
feature working:

- **Test 4, Cypress line 51:** `cy.contains(likesCountSelector, 0)` passes on any text that
  contains a 0, such as "10". Playwright line 40 checks the count is exactly "0".
- **Test 5, Cypress lines 105-107:** `transactions.forEach(...)` checks every amount is in range,
  and passes on an empty list, where it checks nothing. Playwright line 93 first checks the
  filtered feed is not empty.
- **Test 3, Cypress lines 70-74:** the five visibility checks after accepting a request pass on
  the page as it was before "accept" was even clicked. Playwright lines 56, 62 & 63 check the title
  says "requested" before the click, "charged" after it, and that the accept button is gone.

Nothing a Cypress assertion checked was dropped. The 18 Percy snapshots need Cypress's own Percy
token; a team on Percy keeps them with @percy/playwright, or moves to Playwright's
toHaveScreenshot. The other dropped lines are the Percy plugin import, aliases the five tests never
wait on, three steps in test 5 that nothing after them depends on, the mobile network throttle,
and the code-coverage hook.

## How a real move ends

1. **Playwright runs beside Cypress in CI, optional.** Both suites run on every pull request; a
   Playwright failure is reported but doesn't block a merge, while the moved tests prove stable.
2. **Then required.** Once a moved test has a clean record, the Playwright check becomes required.
3. **Then each moved test leaves the Cypress suite.** Each Cypress test whose Playwright twin is
   required is deleted, one by one, until nothing is left to run in Cypress and its job goes.

## Reproduce it

You need Node 22 (`.nvmrc`) and Yarn 1. In a fresh clone:

```bash
yarn install
npx playwright install chromium firefox webkit
sample/stack.sh start                                    # build & serve the app on :3000 and :3001
npx cypress run --spec "cypress/tests/sample/*.spec.ts"  # the five Cypress tests
npx playwright test -c playwright                        # the five Playwright tests, four projects
npx playwright test -c playwright/app-bugs.config.ts     # the sign-up link bug's live check
npx tsc --noEmit -p playwright && npx eslint playwright  # type-check & lint the Playwright suite
sample/repeat.sh playwright 20 evidence/local/playwright # the 20-run evidence (also: cypress)
sample/run-breaks.sh evidence/breaks                     # each break, both suites, then reverted
node sample/summarize.mjs                                # evidence/SUMMARY.md & summary.json
node sample/count-ledger.mjs                             # evidence/ledger-counts.json
sample/stack.sh stop
```

In GitHub Actions: Actions, Tests, Run workflow, with the number of repeats and an optional break
patch. [AGENTS.md](AGENTS.md) has the Playwright suite's conventions and the steps to move another
test.

## What changed from upstream

Everything is as upstream has it at commit `0729f68`, except:

- **Removed:** Cypress Cloud recording (the `projectId` and the recording CI jobs need Cypress's
  own record key), the Renovate config (this copy stays pinned on purpose), upstream's CircleCI
  config and issue-triage workflows (they act on Cypress's own project), and Cypress's logo &
  badges from the README (they are Cypress's marks); the app's own logos are left as upstream has
  them. Upstream's README is kept as [README.upstream.md](README.upstream.md), without its logo &
  badges.
- **Changed:** `retries.runMode` is 0, not 2.
- **Added:** `cypress/tests/sample/` (the five tests, copied from `cypress/tests/ui/` unchanged
  except for one line in test 5: its loop over the three feeds runs for the public feed only,
  `_.each(feedViews, ...)` becoming `_.each(_.pick(feedViews, "public"), ...)`, so the file holds
  one test), `playwright/`, `sample/`,
  `breaks/`, `evidence/`, `.github/workflows/tests.yml`, METHOD.md, LEDGER.md, ESTIMATE.md,
  TIMES.md, AGENTS.md & CLAUDE.md, and `@playwright/test` as a dev dependency.

## What this is not

A demonstration app's suite, not a client's: the Real World App is built to show testing, and a
real product's suite has more history, more flakes and more people. Five tests, not a whole move:
[ESTIMATE.md](ESTIMATE.md) counts the rest.

## Who did it

I've built Cypress suites from nothing at two companies, and moved a test suite to Playwright myself.

I've built test automation from nothing at three companies, for teams that had none. One started as a pilot on a single team and grew to over 50,000 acceptance tests a day, extended by testers on three teams and still in use after I left.

I helped grow a Playwright suite from about 830 to 2,476 tests, coordinated seven release cycles across development, UAT & production, and wrote the framework map the AI agent sessions worked from, so they reused what was there instead of writing it again.

Damien O'Sullivan, Damo Does Things, Cork. [What a move of your suite involves](https://www.damodoesthings.com/playwright-test-automation#move) · [Moving your own suite starts with a QA health check](https://www.damodoesthings.com/qa-health-check)

## Credit

The application and its Cypress suite are [cypress-io/cypress-realworld-app](https://github.com/cypress-io/cypress-realworld-app)
by Cypress.io, used under the MIT licence (see [LICENSE](LICENSE)). The app, its tests and their
patterns are theirs. Not affiliated with or endorsed by Cypress.io.
