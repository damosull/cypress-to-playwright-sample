// A live check on the app bug found while moving test 1 (LEDGER.md, row 1.5): on a freshly loaded
// sign-in page, a real mouse click on "Don't have an account? Sign Up" does not open the sign-up
// page. The username field has autofocus; pressing the mouse on the link blurs it, the "Username
// is required" message appears, the link moves down and the mouse is released beside it.
//
// The test expects the link to work, and is marked test.fail() once the page is in the state the
// bug needs: it passes while the bug is there and turns red the day the app is fixed. Then drop
// test.fail() and let test 1 click the link instead of following it with the keyboard.
//
// Not one of the five moved tests: it runs from playwright/app-bugs.config.ts, outside their runs,
// their evidence and their counts.
import { test, expect } from "../support/fixtures";

test("app bug, expected to fail until fixed: a mouse click on Sign Up opens the sign-up page", async ({
  page,
}) => {
  await page.goto("/signin");
  // The state the bug needs. A failure here is a real failure, not the expected one.
  await expect(page.getByTestId("signin-username").locator("input")).toBeFocused();
  await expect(page.getByTestId("signup")).toBeVisible();

  test.fail(true, "App bug: the click lands beside the Sign Up link (LEDGER.md, row 1.5)");
  await page.getByTestId("signup").click();
  await expect(page).toHaveURL((url) => url.pathname === "/signup");
});
