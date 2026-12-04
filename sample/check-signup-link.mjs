// An app bug found while moving test 1 (LEDGER.md): on a freshly loaded sign-in page, a real mouse
// click on "Don't have an account? Sign Up" does not open the sign-up page. The username field has
// autofocus; pressing the mouse on the link blurs it, Formik shows "Username is required", the
// link moves down, and the mouse is released beside it. Cypress's click does not show this.
//
// Usage, with the app running (sample/stack.sh start):
//   node sample/check-signup-link.mjs > evidence/app-findings/signup-link-click.txt
import { chromium, firefox, webkit } from "@playwright/test";

const tries = 5;
console.log(
  `A real mouse click on the Sign Up link of a freshly loaded /signin, ${tries} tries per engine.`
);
for (const [name, type] of [
  ["chromium", chromium],
  ["firefox", firefox],
  ["webkit", webkit],
]) {
  const browser = await type.launch();
  let reached = 0;
  for (let i = 0; i < tries; i++) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto("http://localhost:3000/signin");
    await page.locator('[data-test="signin-username"] input').waitFor();
    const focused = await page.evaluate(() => document.activeElement?.id ?? null);
    await page.locator('[data-test="signup"]').click();
    const opened = await page
      .waitForURL((url) => url.pathname === "/signup", { timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (opened) reached++;
    if (i === 0)
      console.log(
        `${name} ${type.name() === name ? browser.version() : ""}: focused before the click: #${focused}`
      );
    await page.close();
  }
  console.log(`${name}: the click opened /signup ${reached} of ${tries} times`);
  await browser.close();
}
