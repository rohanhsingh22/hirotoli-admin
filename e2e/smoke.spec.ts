import { expect, test } from "@playwright/test";

test("login renders without a session", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "HiRotoli Admin Console" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Continue with Google/ })).toBeVisible();
});

test("signed-out root redirects to login", async ({ page }) => {
  await page.goto("/overview");
  await expect(page).toHaveURL(/\/login/);
});
