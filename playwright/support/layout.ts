import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { bySelLike } from "./selectors";

/*
 * The steps that differ between the desktop and the mobile layout, where a Cypress test branches
 * on `isMobile()`. They live here so the tests themselves hold no conditionals
 * (eslint-plugin-playwright's no-conditional-in-test); each test passes its `mobileLayout`
 * fixture.
 */

/** Opens the side drawer, which the mobile layout hides behind its toggle. */
export async function openSidenavOnMobile(page: Page, mobileLayout: boolean): Promise<void> {
  if (mobileLayout) await page.getByTestId("sidenav-toggle").click();
}

/**
 * Closes the amount-range filter: on the mobile layout with the drawer's close button, on the
 * desktop by clicking outside the popover, on its backdrop's bottom-right corner. Then checks the
 * filter is gone.
 */
export async function closeAmountRangeFilter(
  page: Page,
  mobileLayout: boolean,
  filter: Locator
): Promise<void> {
  if (mobileLayout) {
    await bySelLike(page, "amount-range-filter-drawer-close").click();
  } else {
    const backdrop = page.locator(".MuiPopover-root .MuiBackdrop-root");
    const box = await backdrop.boundingBox();
    if (!box) throw new Error("the amount-range popover's backdrop is not on screen");
    await backdrop.click({ position: { x: box.width - 10, y: box.height - 10 } });
  }
  await expect(filter).toHaveCount(0);
}
