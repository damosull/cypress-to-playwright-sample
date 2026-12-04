# Times

Two kinds of time, kept apart:

- **Run times**: how long the tests take to run, measured by the test runners on the Mac and
  summarised in [evidence/SUMMARY.md](evidence/SUMMARY.md). Five tests are too few to claim a
  speed difference between the suites.
- **My time**: how long the work took, from the session's clock and the commit times
  (`git log --format='%ad %s' --date=iso`). The work was done with Claude Code in one session on
  4 December 2026. Shared set-up (work a move does once, whatever the number of tests) is kept
  apart from per-test work (work that repeats for each test moved).

## Run times

Median time per test on the Mac, from the 20 local runs of each suite. Source:
[evidence/SUMMARY.md](evidence/SUMMARY.md), generated from the results under `evidence/local/`.

| Test                                        | Cypress, Electron desktop | Cypress, Electron mobile | Playwright, Chromium | Playwright, Firefox | Playwright, WebKit | Playwright, mobile Chromium |
| ------------------------------------------- | ------------------------- | ------------------------ | -------------------- | ------------------- | ------------------ | --------------------------- |
| 1. `auth-signup-onboarding.spec.ts`         | 2.8 s                     | 3.1 s                    | 1.7 s                | 2.5 s               | 2.3 s              | 2.0 s                       |
| 2. `bankaccounts-empty-state.spec.ts`       | 0.8 s                     | 0.8 s                    | 0.8 s                | 0.9 s               | 1.1 s              | 0.8 s                       |
| 3. `new-transaction-request-accept.spec.ts` | 1.7 s                     | 2.3 s                    | 1.7 s                | 1.9 s               | 2.1 s              | 2.3 s                       |
| 4. `notifications-like.spec.ts`             | 1.4 s                     | 1.6 s                    | 1.6 s                | 1.8 s               | 1.8 s              | 1.7 s                       |
| 5. `transaction-feeds-amount-range.spec.ts` | 1.6 s                     | 1.4 s                    | 2.1 s                | 2.4 s               | 2.5 s              | 2.1 s                       |

The whole upstream UI suite (7 spec files, 58 tests) ran once on Electron at desktop size in
66 s, 58 of 58 passing ([evidence/upstream-ui/](evidence/upstream-ui/)).

## My time

| From  | To    | Minutes | Kind     | What                                                                                                                            |
| ----- | ----- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 14:52 | 15:03 | 11      | shared   | Read the brief, the upstream suite, its support code, config & pipelines                                                        |
| 15:03 | 15:11 | 8       | per test | Chose the five tests; wrote and checked the five break patches against Cypress                                                  |
| 15:11 | 15:13 | 2       | shared   | METHOD.md (committed 15:12:53, first and alone), breaks committed 15:12:56                                                      |
| 15:13 | 15:16 | 3       | shared   | Imported upstream, removed Cloud recording, Renovate, logos & badges, retries off, copied the five tests, wrote the run scripts |
| 15:16 | 15:31 | 15      | machine  | Cypress baseline, 20 runs (committed 15:30:57)                                                                                  |
| 15:16 | 15:21 | 5       | shared   | Playwright config, fixtures & helpers, written during the baseline                                                              |
| 15:21 | 15:31 | 10      | per test | The five Playwright tests, written during the baseline                                                                          |
| 15:31 | 15:40 | 9       | per test | First runs, two fixes (sign-up link, popover close), the sign-up link bug confirmed in three engines, break pre-check           |
| 15:40 | 15:44 | 4       | per test | LEDGER.md                                                                                                                       |
| 15:44 | 15:46 | 2       | shared   | CI workflow, AGENTS.md & CLAUDE.md                                                                                              |
| 15:46 | 15:48 | 2       | per test | Five independent reviews, in parallel (each about 2 to 3 minutes)                                                               |
| 15:48 | 15:55 | 7       | per test | Fixed every finding; ledger, guard lines & responses updated                                                                    |
| 15:46 | 15:48 | 2       | machine  | One full run of the upstream UI suite (58 tests), during the reviews                                                            |
| 15:55 | 15:59 | 4       | per test | Second-pass review of the fixes (one fresh reviewer, all five tests)                                                            |
| 15:59 | 16:00 | 1       | per test | Fixed what the second pass found (four ledger rows, two small test changes)                                                     |
| 15:56 | 16:07 | 11      | machine  | Cypress, 20 runs (superseded: its mobile half ran at desktop size)                                                              |
| 15:55 | 16:01 | 6       | shared   | Upstream counts script, estimate & README drafts, the results picture, push & the first CI run                                  |
| 16:08 | 16:21 | 13      | machine  | Playwright, 20 runs, four projects                                                                                              |
| 16:05 | 16:23 | 18      | shared   | CI's Cypress jobs failing at the app wait: diagnosis & a first fix; the Cypress mobile viewport bug found, fixed & proved       |
| 16:23 | 16:35 | 12      | machine  | Cypress baseline re-run, 20 runs                                                                                                |
| 16:23 | 16:34 | 11      | shared   | The second CI fix, a green CI run, its evidence, a summary-script fix                                                           |
| 16:35 | 16:47 | 12      | machine  | Cypress stability re-run, 20 runs                                                                                               |
| 16:47 | 17:04 | 17      | machine  | The five breaks: each applied, both suites run in every configuration, reverted, both run again                                 |
| 17:04 | 17:07 | 3       | shared   | Evidence summary, the results picture, README, TIMES & ESTIMATE filled from the evidence, last checks & push                    |

**Totals.** 61 minutes of shared set-up; 45 minutes of per-test work for
five tests, about 9 minutes a test; 82 minutes of machine time for the
evidence. ESTIMATE.md works from these numbers.

The per-test work was done as a batch (all five tests at each step), so it is timed per step, not
per test; "a test" above is the batch time divided by five. These were the five hardest tests of
the UI suite by the patterns they use (METHOD.md), so the mean is high for the rest.
