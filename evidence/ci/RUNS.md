# CI runs

The workflow, [.github/workflows/tests.yml](../../.github/workflows/tests.yml), run by hand with
one repeat and no break. While the repository was private it was meant to run once; it took four
runs to get one that proves the workflow works, for the reasons below. None used repeats.

| Run                                                                                              | Commit    | Result                                                              | Why                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [47371208186](https://github.com/damosull/cypress-to-playwright-sample/actions/runs/47371208186) | `cb8c34f` | Playwright passed; all four Cypress jobs failed before any test ran | `cypress-io/github-action`'s wait for the app failed 15 ms in: "Socket closed before the connection was established".                                                                                              |
| [47375021466](https://github.com/damosull/cypress-to-playwright-sample/actions/runs/47375021466) | `116e333` | Cancelled                                                           | Started with the wait pointed at 127.0.0.1; cancelled once the Cypress mobile viewport bug was found (see [../baseline/NOTE.md](../baseline/NOTE.md)), so its mobile jobs would not report desktop runs as mobile. |
| [47375362939](https://github.com/damosull/cypress-to-playwright-sample/actions/runs/47375362939) | `014a446` | Playwright passed; all four Cypress jobs failed before any test ran | The same wait error at 127.0.0.1, so the address was not the cause.                                                                                                                                                |
| [47376331478](https://github.com/damosull/cypress-to-playwright-sample/actions/runs/47376331478) | `f9ba32b` | **All six jobs passed**                                             | The Cypress job now starts the app and waits for it as the Playwright job does. Its artifacts are in [run-47376331478/](run-47376331478/).                                                                         |

Run 47376331478, on `ubuntu-24.04` (image 20261129.29.1):

| Job               | Browser                                          | Viewport  | Passed   |
| ----------------- | ------------------------------------------------ | --------- | -------- |
| Cypress 16.1.1    | Chrome 141.0.7390.107                            | 1280x1000 | 5 of 5   |
| Cypress 16.1.1    | Chrome 141.0.7390.107                            | 375x667   | 5 of 5   |
| Cypress 16.1.1    | Firefox 144.0                                    | 1280x1000 | 5 of 5   |
| Cypress 16.1.1    | Firefox 144.0                                    | 375x667   | 5 of 5   |
| Playwright 1.65.2 | Chromium, Firefox, WebKit & mobile-size Chromium |           | 20 of 20 |

Cypress ran in upstream's browser image, `cypress/browsers:node-22.20.0-chrome-141.0.7390.107-1-ff-144.0-edge-141.0.3537.85-1`,
pinned by digest; the viewport above is the one Cypress reports it ran at. One run is not
stability evidence: the 20-repeat CI runs come once the repository is public.
