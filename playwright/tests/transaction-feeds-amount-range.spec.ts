// Moved from cypress/tests/ui/transaction-feeds.spec.ts:318, "filters public transaction feed by
// amount range" (upstream's loop, for the public feed).
// LEDGER.md, test 5, pairs every Cypress line with the line here.
import type { Locator, Page, Response } from "@playwright/test";
import { test, expect } from "../support/fixtures";
import { resultsOf, waitForApi } from "../support/api";
import { bySelLike } from "../support/selectors";
import type { TransactionResponseItem, User } from "../../src/models";

const feed = { tab: "public-tab", path: "/transactions/public" };
const dollarAmountRange = { min: 200, max: 800 };

/**
 * Moves one thumb of the amount slider with the keyboard, as a user can: Page Up and Page Down
 * move a thumb by 10 steps ($100) on its 0-100 scale. The filter declares its slider inside its
 * render function, so each change remounts the slider and drops focus: each press re-focuses the
 * thumb, then waits for the feed request it sends and for the thumb's new value before the next.
 * Returns the feed response to the last press.
 */
async function moveThumb(
  page: Page,
  slider: Locator,
  thumb: 0 | 1,
  key: "PageUp" | "PageDown",
  from: number,
  times: number
): Promise<Response> {
  const input = slider.locator('input[type="range"]').nth(thumb);
  let value = from;
  let response: Response | undefined;
  for (let i = 0; i < times; i++) {
    value += key === "PageUp" ? 10 : -10;
    const filtered = waitForFeed(page, (url) => url.searchParams.get("amountMin") !== null);
    await input.focus();
    await input.press(key);
    response = await filtered;
    await expect(input).toHaveAttribute("aria-valuenow", String(value));
  }
  if (!response) throw new Error("moveThumb: times must be at least 1");
  return response;
}

const isUnfiltered = (url: URL) => url.searchParams.get("amountMin") === null;

function waitForFeed(page: Page, matches: (url: URL) => boolean = () => true) {
  return waitForApi(page, "GET", feed.path, (url) => matches(url));
}

test.describe("Transaction Feed", () => {
  let user: User;

  test.beforeEach(async ({ testData }) => {
    [user] = await testData.filter<User>("users");
  });

  test.describe("filters transaction feeds by amount range", () => {
    test("filters public transaction feed by amount range", async ({ page, app, mobileLayout }) => {
      // The public feed is the home page, so its first, unfiltered page loads at login.
      const firstPage = waitForFeed(page, isUnfiltered);
      await app.loginByXstate(user.username);
      const unfilteredResults = await resultsOf<TransactionResponseItem>(firstPage);
      expect(
        unfilteredResults.some(({ amount }) => amount < 20000 || amount > 80000),
        "the unfiltered feed has amounts outside the range, for the filter to remove"
      ).toBe(true);

      const tab = bySelLike(page, feed.tab);
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");

      // Set the range to $200 - $800 with the real slider: min up 2 x $100, max down 2 x $100.
      await page.getByTestId("transaction-list-filter-amount-range-button").click();
      const filter = page.getByTestId(
        mobileLayout ? "amount-range-filter-drawer" : "transaction-list-filter-amount-range"
      );
      await expect(filter).toBeVisible();
      const slider = bySelLike(page, "filter-amount-range-slider");
      await moveThumb(page, slider, 0, "PageUp", 0, 2);
      const response = await moveThumb(page, slider, 1, "PageDown", 100, 2);

      await expect(bySelLike(page, "filter-amount-range-text")).toContainText(
        `$${dollarAmountRange.min} - $${dollarAmountRange.max}`
      );

      const urlParams = new URL(response.url()).searchParams;
      const rawAmountMin = dollarAmountRange.min * 100;
      const rawAmountMax = dollarAmountRange.max * 100;
      expect(urlParams.get("amountMin")).toBe(`${rawAmountMin}`);
      expect(urlParams.get("amountMax")).toBe(`${rawAmountMax}`);

      const transactions = await resultsOf<TransactionResponseItem>(response);
      expect(transactions.length, "the filtered feed has transactions to check").toBeGreaterThan(0);
      for (const { amount } of transactions) {
        expect(amount).toBeGreaterThanOrEqual(rawAmountMin);
        expect(amount).toBeLessThanOrEqual(rawAmountMax);
      }

      const unfiltered = waitForFeed(page, isUnfiltered);
      await bySelLike(page, "amount-clear-button").click();

      if (mobileLayout) {
        await bySelLike(page, "amount-range-filter-drawer-close").click();
        await expect(filter).toHaveCount(0);
      } else {
        // Close the popover by clicking outside it, on its backdrop's bottom-right corner.
        const backdrop = page.locator(".MuiPopover-root .MuiBackdrop-root");
        const box = await backdrop.boundingBox();
        if (!box) throw new Error("the amount-range popover's backdrop is not on screen");
        await backdrop.click({ position: { x: box.width - 10, y: box.height - 10 } });
        await expect(filter).toHaveCount(0);
      }

      expect(await resultsOf<TransactionResponseItem>(unfiltered)).toEqual(unfilteredResults);
    });
  });
});
