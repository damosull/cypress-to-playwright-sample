// Moved from cypress/tests/ui/bankaccounts.spec.ts:157,
// "renders an empty bank account list state with onboarding modal".
// LEDGER.md, test 2, pairs every Cypress line with the line here.
import { test, expect } from "../support/fixtures";
import { API_URL, isOperation, waitForApi, waitForGraphQL } from "../support/api";
import type { User } from "../../src/models";

type BankAccountList = { data?: { listBankAccount?: unknown[] } };

test.describe("Bank Accounts", () => {
  test.beforeEach(async ({ page, app, testData }) => {
    const user = await testData.find<User>("users");
    // The home page's notifications, so the wait below can only see the /bankaccounts ones.
    const homeNotifications = waitForApi(page, "GET", "/notifications");
    await app.loginByXstate(user.username);
    expect((await homeNotifications).ok(), "GET /notifications").toBe(true);
  });

  test("renders an empty bank account list state with onboarding modal", async ({ page }) => {
    // The bank-account list query goes to the real server; its answer comes back emptied.
    let accountsHidden = 0;
    await page.route(`${API_URL}/graphql`, async (route) => {
      if (!isOperation(route.request().postDataJSON(), "ListBankAccount")) return route.fallback();
      const response = await route.fetch();
      const body = (await response.json().catch(() => ({}))) as BankAccountList;
      if (!response.ok() || !Array.isArray(body.data?.listBankAccount)) {
        accountsHidden = -1; // a broken answer is passed on untouched and fails the check below
        return route.fulfill({ response });
      }
      accountsHidden = body.data.listBankAccount.length;
      body.data.listBankAccount = [];
      await route.fulfill({ response, json: body });
    });

    const notifications = waitForApi(page, "GET", "/notifications");
    const listBankAccount = waitForGraphQL(page, "ListBankAccount");
    await page.goto("/bankaccounts");
    await Promise.all([notifications, listBankAccount]);
    expect(accountsHidden, "bank accounts in the real answer").toBeGreaterThan(0);

    // The dialog and the list read the same bank-accounts service (src/containers/App.tsx), and
    // the dialog opens only on its empty result (UserOnboardingContainer.tsx), so the dialog
    // comes first: once it is open, the list below has rendered from the emptied answer.
    await expect(page.getByTestId("user-onboarding-dialog")).toBeVisible();
    await expect(page.getByTestId("bankaccount-list")).toHaveCount(0);
    await expect(page.getByTestId("empty-list-header")).toContainText("No Bank Accounts");
    await expect(page.getByTestId("nav-top-notifications-count")).toBeAttached();
  });
});
