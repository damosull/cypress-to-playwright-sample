# Review: test 5, transaction-feeds-amount-range

Reviewer: Claude Opus, fresh session. Files read: `cypress/tests/sample/transaction-feeds-amount-range.spec.ts`, `playwright/tests/transaction-feeds-amount-range.spec.ts`, `METHOD.md`, `LEDGER.md` (Summary, Shared set-up, 5. Amount-range filter). No other file was opened and nothing was run.

## Findings

1. **Should fix. Check C (and A, ledger mark).** Playwright 53 and 66; LEDGER 5.11, 5.12.
   The `filtered` wait at 53 only matches a response whose URL has `amountMax=80000`. So the assertion at 66, `expect(urlParams.get("amountMax")).toBe("80000")`, can never fail: any response that reaches it already has that value. In Cypress, line 102 is a real assertion on the next public-feed request. If the app sent a wrong maximum (for example 8000), Cypress would fail at 102. The Playwright test would pass the label check at 57, which reads the slider and not the request, and then time out at 61. Under METHOD.md "What counts", a wait time-out does not count as a caught failure. The minimum check at 65 is still real, because the predicate does not constrain `amountMin`. The ledger marks 5.12 "moved", which overstates it for the maximum.
   Fix: stop the predicate from presupposing the value under test. One way, which also fixes finding 2: in `moveThumb`, start a wait for the next filtered feed response before each key press, with a predicate such as `url.searchParams.get("amountMin") !== null`, and await it after the press. Keep the fourth response as `filtered`, then assert both `amountMin` and `amountMax` at 65-66. Then update LEDGER 5.11 to describe the new wait.

2. **Should fix. Check B (flake risk, not a false pass).** Playwright 18-24, 54-55.
   The file's own comment says every change remounts the slider. `moveThumb` sends four key presses back to back. It waits for neither the previous change's re-render nor its feed request and response. If the response to press n comes back, and the filter re-renders and remounts the slider, between `focus()`/`press()` and the keydown of press n+1, focus is lost and the key press goes nowhere. That makes the run fail or pass depending on timing. The label check at 57 catches it as a failure, so it is not a false pass, but it is timing luck that the 20-run stability evidence would show as flakes. Whether a response re-renders the filter cannot be verified from these files.
   Fix: after each press, wait for the state the press should produce before pressing again. For example, `await expect(input).toHaveAttribute("aria-valuenow", String(expected))` on the re-resolved thumb, plus the per-press response wait from finding 1.

3. **Should fix. Check C.** Playwright 80 (mobile) and 87 (desktop); LEDGER 5.16, 5.19.
   Both absence checks (`toHaveCount(0)` on `amount-range-filter-drawer` and `transaction-list-filter-amount-range`) target test ids that the test never shows to be present. If either id is wrong or later renamed, the check passes at once, whatever the backdrop or close click did. The Cypress test has the same weakness (114, 118), so nothing is lost in the move, but these are assertions that can pass whatever the app does.
   Fix: after opening the filter at 51, assert the container is visible: `await expect(page.getByTestId(mobileLayout ? "amount-range-filter-drawer" : "transaction-list-filter-amount-range")).toBeVisible()`. The later `toHaveCount(0)` then proves it closed.

4. **Note. Check C.** Playwright 48; LEDGER 5.7.
   The public tab is the home page's default (the comment at 41 says so), so `toHaveClass(/Mui-selected/)` passes whether or not the click at 47 did anything. It does still fail if the tab is not selected at all, so it is not vacuous. It is identical in Cypress (82), so nothing is lost. No change needed unless the click itself is meant to be tested.

5. **Note. Check C.** Playwright 44 and 90; LEDGER 5.22.
   `toEqual(unfilteredResults)` passes if both lists are empty. Line 69 makes that unlikely, since the filtered page is non-empty, but the test does not enforce it. Separately, nothing shows that the unfiltered first page holds any amount outside $200 to $800. Without one, the range check at 70-73 and break 05 depend on seed data that cannot be verified from these files.
   Fix (cheap, makes the test stricter): after 44, `expect(unfilteredResults.length).toBeGreaterThan(0)`, and optionally `expect(unfilteredResults.some(({ amount }) => amount < 20000 || amount > 80000)).toBe(true)`.

6. **Note. Check A (ledger wording).** LEDGER 5.18, last column.
   "A click at the centre, which can land on the popover itself" is not how either tool behaves. If another element covers the click point, Playwright's actionability check refuses the click and retries until it times out, and Cypress errors on a covered element. Neither lands the click on the popover. The 5.18 mark ("moved") is right. Only this explanatory text needs correcting.

7. **Note. Check A (drops checked).** LEDGER 5.2, 5.3, 5.13, 5.17, 5.20, 5.21, 5.23.
   Every drop holds up against these files:
   - 5.2 and 5.3 are aliases this test never waits on.
   - 5.13 and 5.23 are Percy snapshots.
   - 5.17 (Cypress 116): 116's test id contains `amount-clear-button`, and a Cypress `.click()` on several elements errors, so on desktop 110 must already have clicked that same button.
   - 5.20 (scroll) and 5.21 (forced click on the date-range button) feed nothing that comes after them. The request awaited at 124 is the one the Clear at 110 sent.

   No Cypress assertion is lost. The only weakening is the amountMax check in finding 1.

8. **Note. Check A (ledger accuracy).** LEDGER Summary and section 5.
   - Every Cypress and Playwright line number in rows 5.1 to 5.23 matches the two files.
   - The counts are right: 23 rows, 13 moved, 3 made stricter, 7 dropped, 2 of them Percy. The Summary's totals (137 / 89 / 18 / 0 / 30 / 19) add up.
   - The three "moved and made stricter" claims hold. 5.6: no `force`. 5.9: the real slider is driven through the chip and the keyboard instead of React's fiber `onChange`. 5.14: line 69 closes the empty-list pass that Cypress's `forEach` allows.
   - The exception is 5.12, see finding 1.

9. **Note. Checks A and B. Cannot verify from these files.**
   - Whether `waitForApi` registers `page.waitForResponse` synchronously, with no `await` before it. If it awaits something first, the waits at 42, 53 and 75 could miss their responses.
   - Whether `waitForApi` checks the response status.
   - Whether `resultsOf` reads `body.results`, as Cypress's `its("response.body.results")` does.
   - Whether `testData.filter("users")` returns the seed's users in the same order, so that `user` is Cypress's `users[0]`.
   - Whether `mobileLayout` applies the 414 px rule.
   - Whether Clear sends a request with no `amountMin`, as the `isUnfiltered` predicate at 26 assumes.

   On fixed waits, the test file itself is clean. It has no `waitForTimeout`, sleep or `setTimeout`, and all three response waits start before the action that triggers them: 42 before login at 43, 53 before the key presses at 54-55, and 75 before Clear at 76.

## Verdict

The move is faithful and mostly stricter than the original. The ledger is accurate, and no fixed waits or races appear in the test file. Before the stability and break runs, two changes are needed. First, the `amountMax` URL check at 66 cannot fail, because the wait predicate at 53 assumes it. Second, the key presses at 54-55 should each wait for the change before them to settle. Asserting that the filter container is visible before the absence checks at 80 and 87 is also recommended.
