# The sign-up link bug, as a live check

[playwright/app-bugs/signup-link-mouse-click.spec.ts](../../../playwright/app-bugs/signup-link-mouse-click.spec.ts)
clicks "Don't have an account? Sign Up" with the mouse on a freshly loaded sign-in page and expects
the sign-up page to open. It is marked `test.fail()`, so Playwright reports it as passing while the
bug is there, and as failing ("Expected to fail, but passed") the day the link works.

Run on the Mac, 10 times in each of Chromium, Firefox and WebKit at desktop size:

```bash
PLAYWRIGHT_JSON_OUTPUT_FILE=evidence/app-findings/live-check/results.json \
  npx playwright test -c playwright/app-bugs.config.ts --repeat-each 10 --reporter=line,json
```

30 of 30 failed as expected, every one on line 24, the check that the sign-up page opened
([results.json](results.json), [output.txt](output.txt)).

Before recording these, two copies of the test, not committed, checked that it can go red:

- with the username field blurred before the click (the error shown, the link already moved down,
  so the click lands on it): "Expected to fail, but passed", red;
- with its first check pointed at a field that does not have focus: a plain failure on that
  check, red, because `test.fail()` is only called once the page is in the state the bug needs.

It runs from its own config, so the five moved tests' runs, evidence and counts hold only the
five.
