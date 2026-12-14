// Moved from cypress/tests/ui/auth.spec.ts:50, "should allow a visitor to sign-up, login, and logout".
// LEDGER.md, test 1, pairs every Cypress line with the line here.
import { test, expect } from "../support/fixtures";
import { waitForApi, waitForGraphQL } from "../support/api";
import { pathIs, signInThroughForm } from "../support/app";
import { openSidenavOnMobile } from "../support/layout";
import { bySelLike, inputIn } from "../support/selectors";

test.describe("User Sign-up and Login", () => {
  test("should allow a visitor to sign-up, login, and logout", async ({ page, mobileLayout }) => {
    const userInfo = {
      firstName: "Bob",
      lastName: "Ross",
      username: "PainterJoy90",
      password: "s3cret",
    };

    // Sign-up User
    await page.goto("/");

    // Followed with the keyboard: a mouse click can miss. The username field has autofocus; pressing
    // the mouse on the link blurs it, its "Username is required" error appears, the link moves
    // down and the release lands beside it. LEDGER.md, test 1, flags this as an app bug.
    await page.getByTestId("signup").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(pathIs("/signup"));
    await expect(page.getByTestId("signup-title")).toBeVisible();
    await expect(page.getByTestId("signup-title")).toContainText("Sign Up");

    await inputIn(page.getByTestId("signup-first-name")).fill(userInfo.firstName);
    await inputIn(page.getByTestId("signup-last-name")).fill(userInfo.lastName);
    await inputIn(page.getByTestId("signup-username")).fill(userInfo.username);
    await inputIn(page.getByTestId("signup-password")).fill(userInfo.password);
    await inputIn(page.getByTestId("signup-confirmPassword")).fill(userInfo.password);
    const signup = waitForApi(page, "POST", "/users");
    await page.getByTestId("signup-submit").click();
    expect((await signup).status(), "POST /users").toBe(201);

    // Login User, through the form. The home page's feed loads behind the onboarding dialog.
    const homeFeed = waitForApi(page, "GET", "/transactions/public");
    await signInThroughForm(page, userInfo.username, userInfo.password);

    // Onboarding
    const dialog = page.getByTestId("user-onboarding-dialog");
    await expect(dialog).toBeVisible();
    expect((await homeFeed).ok(), "GET /transactions/public").toBe(true);
    await expect(page.getByTestId("list-skeleton")).toHaveCount(0);
    await expect(page.getByTestId("nav-top-notifications-count")).toBeAttached();
    await page.getByTestId("user-onboarding-next").click();

    await expect(page.getByTestId("user-onboarding-dialog-title")).toContainText(
      "Create Bank Account"
    );

    await inputIn(bySelLike(page, "bankName-input")).fill("The Best Bank");
    await inputIn(bySelLike(page, "accountNumber-input")).fill("123456789");
    await inputIn(bySelLike(page, "routingNumber-input")).fill("987654321");
    const createBankAccount = waitForGraphQL(page, "CreateBankAccount");
    await bySelLike(dialog, "submit").click();

    const created = await createBankAccount;
    expect(created.ok(), "CreateBankAccount").toBe(true);
    expect(await created.json(), "CreateBankAccount has no GraphQL errors").not.toHaveProperty(
      "errors"
    );

    await expect(page.getByTestId("user-onboarding-dialog-title")).toContainText("Finished");
    await expect(page.getByTestId("user-onboarding-dialog-content")).toContainText(
      "You're all set!"
    );
    await page.getByTestId("user-onboarding-next").click();
    await expect(dialog).toBeHidden();

    await expect(page.getByTestId("transaction-list")).toBeVisible();

    // Logout User
    await openSidenavOnMobile(page, mobileLayout);
    await page.getByTestId("sidenav-signout").click();
    await expect(page).toHaveURL(pathIs("/signin"));
  });
});
