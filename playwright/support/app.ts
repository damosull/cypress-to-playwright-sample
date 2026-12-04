import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import type { User } from "../../src/models";
import { waitForApi } from "./api";
import { bySelLike, inputIn } from "./selectors";

/** The app's XState services, as it puts them on `window` for tests. */
type Service = { send: (event: string, payload?: object) => unknown };

declare global {
  interface Window {
    Cypress?: unknown;
    authService?: Service;
    createTransactionService?: Service;
  }
}

/** Pathname check for `expect(page).toHaveURL`, the equivalent of `cy.location("pathname")`. */
export const pathIs = (pathname: string) => (url: URL) => url.pathname === pathname;

/**
 * Signs in through the real sign-in form: Cypress's `cy.login`. Asserts the login request
 * succeeded, which `cy.login` waited for but did not check.
 */
export async function signInThroughForm(
  page: Page,
  username: string,
  password: string
): Promise<void> {
  if (new URL(page.url()).pathname !== "/signin") await page.goto("/signin");
  await inputIn(page.getByTestId("signin-username")).fill(username);
  await inputIn(page.getByTestId("signin-password")).fill(password);
  const login = waitForApi(page, "POST", "/login");
  await page.getByTestId("signin-submit").click();
  expect((await login).status(), "POST /login").toBe(200);
}

export type TransactionPayload = {
  transactionType: "payment" | "request";
  amount: number;
  description: string;
  sender: User;
  receiver: User;
};

/**
 * The XState shortcuts Cypress's custom commands use, kept where a test uses them to set up state
 * rather than to test it (LEDGER.md says which, test by test). They run in the page with
 * `page.evaluate`, on the same `window` services the Cypress commands use.
 *
 * The app puts `authService` on `window` only when `window.Cypress` is set (src/containers/App.tsx).
 * The `app` fixture sets that flag before the app loads, so the same seam serves both suites. A
 * real move would rename the flag to something tool-neutral: an app change this sample does not
 * make.
 */
export class AppActions {
  constructor(
    private readonly page: Page,
    private readonly mobileLayout: boolean,
    private readonly defaultPassword: string
  ) {}

  /** `cy.loginByXstate`: sends LOGIN to `window.authService` from the sign-in page. */
  async loginByXstate(username: string, password: string = this.defaultPassword): Promise<void> {
    const { page } = this;
    await page.goto("/signin");
    await page.waitForFunction(() => Boolean(window.authService));
    const login = waitForApi(page, "POST", "/login");
    await page.evaluate(
      ([name, pass]) => window.authService?.send("LOGIN", { username: name, password: pass }),
      [username, password] as const
    );
    expect((await login).status(), `POST /login as ${username}`).toBe(200);
    await expect(page).toHaveURL(pathIs("/"));
    await expect(page.getByTestId("list-skeleton")).toHaveCount(0);
  }

  /** `cy.logoutByXstate`: sends LOGOUT and waits for the sign-in page. */
  async logoutByXstate(): Promise<void> {
    const { page } = this;
    await page.evaluate(() => window.authService?.send("LOGOUT"));
    await expect(page).toHaveURL(pathIs("/signin"));
  }

  /**
   * `cy.switchUserByXstate`: logs out, logs in as `username`, and checks the side drawer shows
   * them. On the mobile layout the drawer is opened to check and then closed; Cypress closes it
   * with a forced click on the toggle under the drawer's backdrop, this clicks the backdrop
   * itself, beside the drawer, as a user would.
   */
  async switchUserByXstate(username: string): Promise<void> {
    const { page } = this;
    await this.logoutByXstate();
    await this.loginByXstate(username);
    if (this.mobileLayout) {
      await page.getByTestId("sidenav-toggle").click();
      await expect(page.getByTestId("sidenav-username")).toContainText(username);
      await this.closeMobileDrawer();
    } else {
      await expect(page.getByTestId("sidenav-username")).toContainText(username);
    }
    await expect(page.getByTestId("list-skeleton")).toHaveCount(0);
    await expect.poll(() => bySelLike(page, "transaction-item").count()).toBeGreaterThan(1);
  }

  /** Closes the mobile side drawer by clicking its backdrop to the right of the drawer. */
  async closeMobileDrawer(): Promise<void> {
    const backdrop = this.page.getByTestId("sidenav").locator(".MuiBackdrop-root");
    const box = await backdrop.boundingBox();
    if (!box) throw new Error("the side drawer's backdrop is not on screen");
    await backdrop.click({ position: { x: box.width - 10, y: box.height / 2 } });
    await expect(this.page.getByTestId("sidenav-username")).toBeHidden();
  }

  /**
   * `cy.createTransaction`: sends SET_USERS and CREATE to `window.createTransactionService`, which
   * exists once the new-transaction page is open. Start a wait for POST /transactions first.
   */
  async createTransaction(payload: TransactionPayload): Promise<void> {
    const { page } = this;
    await page.waitForFunction(() => Boolean(window.createTransactionService));
    await page.evaluate((p) => {
      const service = window.createTransactionService;
      service?.send("SET_USERS", p);
      service?.send("CREATE", {
        amount: p.amount,
        description: p.description,
        transactionType: p.transactionType,
        senderId: p.sender.id,
        receiverId: p.receiver.id,
      });
    }, payload);
  }
}
