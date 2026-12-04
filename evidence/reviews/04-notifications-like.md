# Review: test 4, notifications-like

Reviewer: Claude Opus, fresh session. Files read, and no others: `cypress/tests/sample/notifications-like.spec.ts`, `playwright/tests/notifications-like.spec.ts`, `METHOD.md`, `LEDGER.md` (Summary, Shared set-up, 4. Like & notify).

## Findings

1. **should fix, C (and A, the claim in ledger 4.26).** `playwright/tests/notifications-like.spec.ts` lines 50, 53 and 62. `preDismissedNotificationCount` is the length of the response body, and line 53 checks the *rendered* list against a hard-coded 9. Nothing ties the two together. Line 62 checks for `preDismissedNotificationCount - 1` items. If the response ever holds one more result than the list renders (10 against 9), line 62 passes at once, before or without any dismissal. Ledger 4.26 says "exactly one fewer", but that is only one fewer than the response count, not one fewer than what was on screen. Cypress had the same gap, and a looser one (`lessThan`), so nothing is lost; the "stricter" claim just isn't fully earned. Fix: before the click, add `expect(preDismissedNotificationCount, "the response and the list agree").toBe(9)`, or `await expect(items).toHaveCount(preDismissedNotificationCount)`. Then line 62 can only pass once an item has really gone.

2. **should fix, B (and A, the note in ledger 4.19).** `playwright/tests/notifications-like.spec.ts` lines 46-50. The wait at line 48 starts after `app.switchUserByXstate(userB.username)` has returned. Logging in as user B loads the home page, which sends its own `GET /notifications` (the request Cypress line 62 waited for). If that response is still in flight when line 48 starts, line 48 can match it instead of the /notifications page's request. The count read is user B's either way, so the value is probably the same. But which response gets read depends on timing, and ledger 4.19's "Read from the /notifications page's own request" is not guaranteed by the code. I cannot verify from these files whether `switchUserByXstate` already waits for the home page's notifications. Fix: mirror Cypress. Start a `waitForApi(page, "GET", "/notifications")` before line 46 and await it after (this is Cypress line 62's wait, and it could also supply `preDismissedNotificationCount`). Then start line 48's wait, so it can only match the request from `page.goto("/notifications")`.

3. **should fix, B.** `playwright/tests/notifications-like.spec.ts` lines 41-46. The like's own request is never awaited before the test logs user A out at line 46. Lines 43-44 (button disabled, count "1") prove the server stored the like only if the UI updates after the server answers. If the UI updates optimistically, the test passes only when the like request happens to finish before the logout. When it doesn't, the 9-item check at line 53 fails for a timing reason, not a feature reason. I cannot verify from these files whether the update is optimistic, or what path the like is sent to. Cypress had the same gap, so nothing is lost. Fix: start `waitForApi(page, "POST", <the likes route>)` before line 41, and after line 44 assert its status is OK. In the ledger, mark 4.13 "moved and made stricter" with the reason.

4. **note, C.** `playwright/tests/notifications-like.spec.ts` lines 54-55. The first-item check ("user A's first name" and "liked") can only fail if the seed does not already put a like from user A at the top of user B's list. I cannot verify the seed from these files. Line 53, the count of 9, is the real guard, as ledger 4.22 and METHOD's break 04 already say. A smaller point: `toContainText(userA.firstName)` would pass on anything if the seeded first name were an empty string. A one-line guard, `expect(userA.firstName).toBeTruthy()`, rules that out.

5. **note, A/B: cannot verify from these files.** Several judgements depend on helpers I was not allowed to open:
   - Whether `waitForApi(page, "GET", "/notifications")` matches the way Cypress's glob `/notifications*` does (with a query string, and not `/notifications/:id`).
   - Whether the regex at line 58 is tested against the path or the full URL. Anchored with `^`, a full-URL match would never fire, though that would fail loudly rather than pass.
   - What `resultsOf` reads.
   - That the `seed` fixture asserts 200.
   - Ledger 4.24's claim that only one "mark read" control renders per item on each layout.

   In every case I can see, a wrong helper would make the test fail or time out, not pass silently.

6. **note, A: ledger accuracy, no fault found.** Every Cypress line number in rows 4.1-4.27 matches the sample file, and every Playwright line number matches the moved file. The 27 rows add up to the Summary row: 16 moved, 6 moved and made stricter, 0 cheaper layer, 5 dropped and flagged, 4 of them Percy. Every Cypress step and assertion (sample lines 17-83) has a row. `ctx.userC` is taken at line 27 and never used, so leaving it out loses nothing. The dropped lines hold up:
   - 4.3: the `createTransaction` and `postComment` aliases are never waited on in this test.
   - 4.11, 4.16, 4.18 and 4.27: the four Percy snapshots, with METHOD's reason.

   Three of the "stricter" claims are true as stated:
   - 4.10: line 33 adds the "more than 0" check.
   - 4.12 and 4.15: `cy.contains(sel, 0)` is a substring match, and `toHaveText` is exact.
   - 4.25: line 60 asserts 204, where Cypress only waited.

   4.24 (no `force`) is true for the test. The single-control reason behind it cannot be verified (finding 5). 4.26 is qualified by finding 1. One side note on the Cypress copy's header: it says upstream lines "1-26 & 28-81". But METHOD's `notifications.spec.ts:68` is sample line 71, a fixed offset of 3 from line 4 onward, so sample line 30 sits where upstream line 27 would be. Sample lines 85-86 (closing braces) also come from neither range. I cannot verify upstream from these files, and none of this affects the ledger's numbers.

**Check B, fixed waits:** none. There is no `waitForTimeout`, sleep, `setTimeout` or polling loop. The other three response waits (lines 23, 28 and 58) all start before the action that triggers them. The only timing problems are findings 2 and 3.

**Check C, assertions that can't fail:** none outright. Every assertion reads a value from the app or the database, not one the test set itself, and there is no loop over a list that might be empty. Findings 1 and 4 are the places where an assertion is weaker than it looks.

## Verdict

The move is faithful. Nothing the Cypress test checked is lost without a flag, and the ledger's line numbers, marks and totals are accurate. There is nothing that must be fixed. Three should-fix items would make the test as strict and deterministic as the ledger says it is: tie the response count to the rendered list before dismissing, wait for user B's home-page notifications before starting the /notifications wait, and await the like request before switching users.
