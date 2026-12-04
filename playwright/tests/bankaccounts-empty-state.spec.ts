// Moved from cypress/tests/ui/bankaccounts.spec.ts:157,
// "renders an empty bank account list state with onboarding modal".
// LEDGER.md, test 2, pairs every Cypress line with the line here.
import { test, expect } from "../support/fixtures";
import { API_URL, isOperation, waitForApi, waitForGraphQL } from "../support/api";
import type { User } from "../../src/models";

test.describe("Bank Accounts", () => {
  test.beforeEach(async ({ app, testData }) => {
    const user = await testData.find<User>("users");
    await app.loginByXstate(user.username);
  });

  test("renders an empty bank account list state with onboarding modal", async ({ page }) => {
    // The bank-account list query goes to the real server; its answer comes back emptied.
    let accountsHidden = 0;
    await page.route(`${API_URL}/graphql`, async (route) => {
      if (!isOperation(route.request().postDataJSON(), "ListBankAccount")) return route.fallback();
      const response = await route.fetch();
      const body = (await response.json()) as { data: { listBankAccount: unknown[] } };
      accountsHidden = body.data.listBankAccount.length;
      body.data.listBankAccount = [];
      await route.fulfill({ response, json: body });
    });

    const notifications = waitForApi(page, "GET", "/notifications");
    const listBankAccount = waitForGraphQL(page, "ListBankAccount");
    await page.goto("/bankaccounts");
    await notifications;
    await listBankAccount;
    expect(accountsHidden, "bank accounts in the real answer").toBeGreaterThan(0);

    // The dialog opens only once the bank-account query has come back empty, so it comes first:
    // after it, the list and the empty state below have rendered from the emptied answer.
    await expect(page.getByTestId("user-onboarding-dialog")).toBeVisible();
    await expect(page.getByTestId("bankaccount-list")).toHaveCount(0);
    await expect(page.getByTestId("empty-list-header")).toContainText("No Bank Accounts");
    await expect(page.getByTestId("nav-top-notifications-count")).toBeAttached();
  });
});
