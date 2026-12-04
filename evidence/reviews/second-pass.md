# Second-pass review

Reviewer: Claude Opus, fresh session. Files read, and no others: `METHOD.md`, `LEDGER.md`, `evidence/reviews/01-auth-signup-onboarding.md`, `02-bankaccounts-empty-state.md`, `03-new-transaction-request-accept.md`, `04-notifications-like.md`, `05-transaction-feeds-amount-range.md`, `evidence/reviews/RESPONSES.md`, and for each of the five tests `cypress/tests/sample/<name>.spec.ts` and `playwright/tests/<name>.spec.ts`. Nothing was run. Helpers (`playwright/support/*`) and app source were not opened. Where a judgement depends on them it says "cannot verify from these files", and RESPONSES.md's account of them is taken as a claim, not as proof.

## Findings

What was checked, for each test: every first-pass finding marked fixed against the current Playwright file, and RESPONSES.md's cited lines; the three original checks on the current files (nothing lost without a flag, no fixed or late-started waits, no assertion that cannot fail); and every line number in the ledger section, in the Cypress and Playwright columns and in the notes, plus the marks and the Summary counts.

What holds:
- All 11 "should fix" findings from the first pass are fixed in the code, or answered as the reviewer allowed (test 2, finding 2: by citing app source and break evidence).
- RESPONSES.md cites the right Playwright lines for every fix.
- No test file has a fixed wait (no `waitForTimeout`, sleep, `setTimeout` or polling loop).
- Every response wait starts before the action that triggers it: test 1 at 34/35, 39/40 and 57/58; test 2 at 12/13 and 33-34/35; test 3 at 36/37, 44/46 and 57/58; test 4 at 23/24, 28/29, 41/42, 50/51, 54/55 and 66/67; test 5 at 33/35, 59/60 and 98/99.
- Every Cypress check has a row in the ledger.
- Every ledger mark is justified by the current code.
- The Summary counts match the rows: 19/6/0/7, 11/2/0/2, 19/4/0/5, 14/8/0/5 and 10/6/0/7, with 137/82/26/0/29/19 in all. The Percy total of 18 in the tests is also right.
- All five sample headers agree with METHOD's upstream line numbers and break lines. Applying each header's offset puts upstream 50, 157, 202, 29 and 318 on the sample `it` lines, and the guard lines on sample 67, 65, 88, 71 and 106.

The problems are four stale Playwright line numbers in the ledger, and the claim in RESPONSES.md that the line numbers were all updated.

### Test 1, auth-signup-onboarding

1. **should fix.** `LEDGER.md` row 1.3, Playwright column. It says `55`. The `waitForGraphQL(page, "CreateBankAccount")` that replaces the alias is at line 57. Line 55 is the account-number `fill`. The number is from before the fixes: the first review placed this wait at 55, and the two lines added at 39 and 45 moved it down two. Row 1.22 already cites 57 correctly. Fix: change `55` to `57` in row 1.3.

   Everything else in test 1 holds:
   - Finding 1: the home-feed wait starts at 39, before `signInThroughForm` (40), and is asserted OK at 45, before the skeleton absence check at 46. RESPONSES says "lines 39, 45-46", which is right. One part cannot be verified from these files: that the feed's request is `GET /transactions/public` with that exact pathname. If it were not, the wait would time out; it could not pass falsely.
   - Finding 2: `expect(dialog).toBeHidden()` is at 71. It is meaningful there, because 44 and 66-69 prove the same dialog was open.
   - Finding 5: the 1.5 note now says the mouse path is covered by no test.
   - Every other line number in rows 1.1-1.32 is right, including the ones quoted in notes (25, 39, 71, 73).

### Test 2, bankaccounts-empty-state

2. **note.** `playwright/tests/bankaccounts-empty-state.spec.ts` lines 22-27. RESPONSES finding 4 says a broken answer "is passed on untouched and records it, so the named check at line 37 fails instead". That holds only for a JSON body. `response.json()` at line 23 runs before the `response.ok()` check at line 24. So a non-JSON error body, such as a 5xx with an HTML or text body, throws inside the route handler, the request is never fulfilled, and the test ends as a time-out at line 36. That is still not a false pass. Fix (optional): check `response.ok()` before parsing, or wrap the parse in `try`, and on failure set `accountsHidden = -1` and `route.fulfill({ response })`.

   Everything else in test 2 holds:
   - Finding 1: the home page's notifications are awaited and asserted OK in `beforeEach`, at 12 and 14.
   - Finding 2: the test comment (39-41) and ledger 2.11 cite the app source. That the cited app lines say what is claimed cannot be verified from these files.
   - Finding 5: `Promise.all` is at line 36.
   - Every line number in rows 2.1-2.15 is right, including those in notes (33, 37, 42).

### Test 3, new-transaction-request-accept

3. **should fix.** `LEDGER.md` row 3.5 (Cypress 29, alias `PATCH /transactions/*`), Playwright column. It says `53`. The PATCH wait is at line 57; line 53 is the `transaction-detail-header` `toBeAttached()`. This is the number from before the fix, which inserted lines 54-55. Row 3.21 already cites 57 correctly. Fix: change `53` to `57` in row 3.5.

4. **note.** RESPONSES.md, test 3, finding 2. The first review's finding 2 had a second half that RESPONSES does not answer: whether the seed already holds a transaction described "Fancy Hotel". With the tab check now at 48, a seeded "Fancy Hotel" at the top of the receiver's personal list would most likely fail later, at 55 ("requested") or at 78 (the exact credited balance), rather than pass falsely. So this is low risk. Fix: add a line to RESPONSES saying whether the seed has one. That cannot be verified from these files.

   Everything else in test 3 holds:
   - Finding 1: "requested" is checked at 55, before the click, and "charged" at 61, after it. The accept-button absence check follows at 62. That the app renders those words (`TransactionTitle.tsx`) cannot be verified from these files.
   - Finding 2: the "Mine" tab is asserted selected at 48.
   - Finding 7: the payload row is now 3.7.
   - Every other line number in rows 3.1-3.28 is right, including those in notes (48, 55, 61, 62, 63-67).

### Test 4, notifications-like

5. **should fix.** `LEDGER.md` row 4.4 (Cypress 21, alias `PATCH /notifications/*`), Playwright column. It says `58`. The PATCH wait is at line 66; line 58 is the `items` locator. The lines added at 41-43, 48-52, 60 and 61 moved it down; row 4.25 already cites 66 correctly. Fix: change `58` to `66` in row 4.4.

6. **should fix.** `LEDGER.md` row 4.23 (Cypress 76, `cy.log("Marks notification as read")`), Playwright column. It says `57`. Line 57 is blank; the comment is at line 65. Fix: change `57` to `65` in row 4.23.

7. **note.** `playwright/tests/notifications-like.spec.ts` lines 25 and 52. Both home-page notification waits are awaited without checking the status. Test 2 does check it, at line 14. The fix for first-pass finding 2 depends on line 52 resolving on user B's home-page request. It would not, if anything during `switchUserByXstate` sent an earlier `GET /notifications`, for example a 401 from user A's page during the logout. With no status check, that would go unnoticed, and the wait at 54 could again match the home page's response. The count read would still be user B's, so this is a flake risk, not a false pass. Whether the helper's logout sends such a request cannot be verified from these files. Fix (optional): `expect((await userBHomeNotifications).ok(), "GET /notifications").toBe(true)`, and the same at 25.

   Everything else in test 4 holds:
   - Finding 1: line 60 ties the response count to the list's 9 (line 59), so the "one fewer" check at 70 counts from what was on screen.
   - Finding 2: the home-page wait wraps the switch, at 50-52.
   - Finding 3: the like's request is awaited and asserted OK at 41-43. That its path is `/likes/:transactionId` cannot be verified from these files; a wrong path would time out, not pass.
   - Finding 4: the first-name guard is at 61.
   - Finding 6: the sample header now reads upstream "lines 1-81". That is consistent with the file: METHOD's `notifications.spec.ts:29` and `:68` land on sample 32 and 71.
   - Every other line number in rows 4.1-4.27 is right, including those in notes (50, 52, 54-56, 59, 60, 70).

### Test 5, transaction-feeds-amount-range

8. **note.** `playwright/tests/transaction-feeds-amount-range.spec.ts` lines 31-38 (`moveThumb`), RESPONSES finding 2. The fix narrows the race the first reviewer described, but does not close it. `await filtered` (line 36) resolves when the browser receives the response, not when the app has handled it. `aria-valuenow` (line 37) is already true from the key press's own re-render. So if handling the response re-renders the filter and remounts the slider, that remount can still land between `focus()` / `press()` of the next press and lose that key press. That would fail at line 37 as a time-out on a non-guard assertion, a flake rather than a false pass. Separately, if one change sends two feed requests, the second can satisfy the next press's wait early. The final response would then carry the earlier `amountMax` and fail at 89: again a flake, never a pass. Whether either happens cannot be verified from these files. Fix: none needed if the 20-run stability evidence shows no failures at line 37 or 89. If it does show some, also wait after each press for a rendered result of the response before pressing again (for example `list-skeleton` count 0, if the feed shows one).

   Everything else in test 5 holds:
   - Finding 1: each press waits for any response with `amountMin` set (33), and both URL values are asserted on the last one (88-89). Neither check is presupposed by the wait, so both can fail.
   - Finding 3: the container is shown visible at 76, and the same locator is asserted gone at 103 (mobile) and 110 (desktop).
   - Finding 5: the unfiltered page must hold amounts outside the range (62-65). That also makes the deep-equal at 113 compare a non-empty list.
   - Finding 6: the ledger 5.18 conversion text is corrected.
   - Every line number in rows 5.1-5.23 is right, including those in notes (62-65, 76, 92, 94, 103, 113).

### Across the five

9. **should fix.** `evidence/reviews/RESPONSES.md` line 11: "LEDGER.md's line numbers, marks and totals were updated to match." The marks and totals were. The line numbers were not, in four places (findings 1, 3, 5 and 6). All four are rows whose Playwright line was pushed down by an inserted fix while the row itself was not re-marked, so it looks like only rows touched by a fix were re-checked. Fix: correct the four rows, then re-check every Playwright column against the files, rather than only the rows a fix touched.

## Verdict

The fixes hold. Every first-pass "should fix" is fixed in the Playwright files or answered with the evidence the reviewer asked for, and RESPONSES.md cites the right lines for each fix. None of the fixes adds a fixed wait or a wait started after its trigger, or an assertion that cannot fail. Nothing the Cypress tests checked is lost without a flag. The ledger's marks and Summary counts are right.

Four ledger line numbers are stale (rows 1.3, 3.5, 4.4 and 4.23), which makes RESPONSES.md's "line numbers updated" untrue as written. They are should-fix corrections to the ledger, with no effect on what the tests check. There is no "must fix". The three notes (test 2's non-JSON error path, test 4's unchecked home-page waits, test 5's per-press settle) are flake or diagnostic risks, not false passes. The stability and break runs are the place to confirm them.
