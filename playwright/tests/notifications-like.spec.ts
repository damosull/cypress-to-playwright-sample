// Moved from cypress/tests/ui/notifications.spec.ts:29, "User A likes a transaction of User B;
// User B gets notification that User A liked transaction".
// LEDGER.md, test 4, pairs every Cypress line with the line here.
import { test, expect } from "../support/fixtures";
import { resultsOf, waitForApi } from "../support/api";
import { bySelLike } from "../support/selectors";
import type { Transaction, User } from "../../src/models";

test.describe("Notifications", () => {
  let userA: User;
  let userB: User;

  test.beforeEach(async ({ testData }) => {
    [userA, userB] = await testData.filter<User>("users");
  });

  test.describe("notifications from user interactions", () => {
    test("User A likes a transaction of User B; User B gets notification that User A liked transaction", async ({
      page,
      app,
      testData,
    }) => {
      const homeNotifications = waitForApi(page, "GET", "/notifications");
      await app.loginByXstate(userA.username);
      expect((await homeNotifications).ok(), "GET /notifications").toBe(true);

      const transaction = await testData.find<Transaction>("transactions", { senderId: userB.id });
      const notifications = waitForApi(page, "GET", "/notifications");
      await page.goto(`/transaction/${transaction.id}`);

      // Renders the notifications badge with count
      const notificationCount = (await resultsOf(notifications)).length;
      expect(notificationCount, "user A has unread notifications to count").toBeGreaterThan(0);
      await expect(page.getByTestId("nav-top-notifications-count")).toHaveText(
        `${notificationCount}`
      );

      const likeCount = bySelLike(page, "transaction-like-count");
      const likeButton = bySelLike(page, "like-button");
      await expect(likeCount).toHaveText("0");
      const like = waitForApi(page, "POST", `/likes/${transaction.id}`);
      await likeButton.click();
      expect((await like).ok(), "POST /likes/:transactionId").toBe(true);
      // a successful "like" should disable the button and increment the number of likes
      await expect(likeButton).toBeDisabled();
      await expect(likeCount).toHaveText("1");

      // User B's home page loads its notifications first; the wait after it sees only the
      // /notifications page's own request.
      const userBHomeNotifications = waitForApi(page, "GET", "/notifications");
      await app.switchUserByXstate(userB.username);
      expect((await userBHomeNotifications).ok(), "GET /notifications").toBe(true);

      const userBNotifications = waitForApi(page, "GET", "/notifications");
      await page.goto("/notifications");
      const preDismissedNotificationCount = (await resultsOf(userBNotifications)).length;

      const items = bySelLike(page, "notification-list-item");
      await expect(items).toHaveCount(9);
      expect(preDismissedNotificationCount, "the list shows every notification").toBe(9);
      expect(userA.firstName, "user A has a first name to look for").not.toBe("");
      await expect(items.first()).toContainText(userA.firstName);
      await expect(items.first()).toContainText("liked");

      // Marks notification as read
      const updateNotification = waitForApi(page, "PATCH", /^\/notifications\/[^/]+$/);
      await bySelLike(page, "notification-mark-read").first().click();
      expect((await updateNotification).status(), "PATCH /notifications/:id").toBe(204);

      await expect(items).toHaveCount(preDismissedNotificationCount - 1);
    });
  });
});
