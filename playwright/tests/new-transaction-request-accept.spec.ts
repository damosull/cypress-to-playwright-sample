// Moved from cypress/tests/ui/new-transaction.spec.ts:202,
// "submits a transaction request and accepts the request for the receiver".
// LEDGER.md, test 3, pairs every Cypress line with the line here.
import { test, expect } from "../support/fixtures";
import { waitForApi } from "../support/api";
import type { TransactionPayload } from "../support/app";
import { openSidenavOnMobile } from "../support/layout";
import { usd } from "../support/money";
import { bySelLike } from "../support/selectors";
import type { User } from "../../src/models";

test.describe("New Transaction", () => {
  let user: User;
  let contact: User;

  test.beforeEach(async ({ app, testData }) => {
    const users = await testData.filter<User>("users");
    [user, contact] = users;
    await app.loginByXstate(user.username);
  });

  test("submits a transaction request and accepts the request for the receiver", async ({
    page,
    app,
    mobileLayout,
  }) => {
    const transactionPayload: TransactionPayload = {
      transactionType: "request",
      amount: 100,
      description: "Fancy Hotel",
      sender: user,
      receiver: contact,
    };

    // Set-up: the request is created through the app's XState service, as in Cypress.
    await bySelLike(page, "new-transaction").click();
    const createTransaction = waitForApi(page, "POST", "/transactions");
    await app.createTransaction(transactionPayload);
    expect((await createTransaction).ok(), "POST /transactions").toBe(true);
    await expect(page.getByTestId("new-transaction-create-another-transaction")).toBeVisible();

    // The receiver accepts the request.
    await app.switchUserByXstate(contact.username);

    const personalTransactions = waitForApi(page, "GET", "/transactions");
    const personalTab = bySelLike(page, "personal-tab");
    await personalTab.click();
    await personalTransactions;
    await expect(personalTab).toHaveAttribute("aria-selected", "true");

    const request = bySelLike(page, "transaction-item").first();
    await expect(request).toContainText(transactionPayload.description);
    await request.click();
    await expect(page.getByTestId("transaction-detail-header")).toBeAttached();
    const action = bySelLike(page, "transaction-action");
    await expect(action).toHaveText("requested");

    const updateTransaction = waitForApi(page, "PATCH", /^\/transactions\/[^/]+$/);
    await bySelLike(page, "accept-request").click();
    expect((await updateTransaction).status(), "PATCH /transactions/:id").toBe(204);
    // The page now shows the request as accepted: "charged" in its title, no accept button.
    await expect(action).toHaveText("charged");
    await expect(bySelLike(page, "accept-request")).toHaveCount(0);
    await expect(bySelLike(page, "transaction-detail-header")).toBeVisible();
    await expect(bySelLike(page, "transaction-amount")).toBeVisible();
    await expect(bySelLike(page, "sender-avatar")).toBeVisible();
    await expect(bySelLike(page, "receiver-avatar")).toBeVisible();
    await expect(bySelLike(page, "transaction-description")).toBeVisible();

    // The requester has been paid.
    await app.switchUserByXstate(user.username);

    const updatedAccountBalance = usd(user.balance + transactionPayload.amount * 100);

    await openSidenavOnMobile(page, mobileLayout);

    await expect(bySelLike(page, "user-balance")).toContainText(updatedAccountBalance);
  });
});
