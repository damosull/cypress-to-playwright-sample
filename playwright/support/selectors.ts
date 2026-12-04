import type { Locator, Page } from "@playwright/test";

/**
 * Elements whose `data-test` attribute contains `fragment`: Cypress's `cy.getBySelLike`.
 *
 * Use `getByTestId` for an exact `data-test` (the config sets `testIdAttribute: "data-test"`).
 * Use this only where the attribute carries an id or a prefix, such as `transaction-item-<id>`
 * or `bankaccount-bankName-input`. Playwright is strict: acting on a locator that matches more
 * than one element fails, where Cypress would act on all of them or the first.
 */
export function bySelLike(scope: Page | Locator, fragment: string): Locator {
  return scope.locator(`[data-test*="${fragment}"]`);
}

/** The text input inside a Material UI TextField whose root carries `data-test`. */
export function inputIn(field: Locator): Locator {
  return field.locator("input");
}
