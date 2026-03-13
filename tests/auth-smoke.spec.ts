import { expect, test } from "@playwright/test";

test.describe("Frontend auth smoke", () => {
  test("landing CTA routes to signup", async ({ page }) => {
    await page.goto("/landing");
    await expect(page.getByRole("heading", { name: /study harder/i })).toBeVisible();

    await page.getByRole("button", { name: /get started/i }).first().click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { name: /create your account/i })).toBeVisible();
  });

  test("signup shows client-side password validation", async ({ page }) => {
    await page.goto("/signup");

    await page.getByPlaceholder("Your name").fill("Playwright User");
    await page.getByPlaceholder("you@university.edu").fill("playwright.user@example.com");
    const password = page.getByPlaceholder("Min 8 characters");
    await password.fill("short");
    await page.getByRole("button", { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/signup$/);
    const tooShort = await password.evaluate((el) => {
      const input = el as HTMLInputElement;
      return input.validity.tooShort;
    });
    expect(tooShort).toBeTruthy();
  });

  test("login forgot-password panel toggles and returns", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();

    await page.getByRole("button", { name: /forgot password\?/i }).click();
    await expect(page.getByRole("heading", { name: /reset your password/i })).toBeVisible();

    await page.getByRole("button", { name: /back to sign in/i }).click();
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
  });

  test("auth callback without code redirects to login", async ({ page }) => {
    await page.goto("/auth/callback");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
  });

  test("login submit with fake credentials stays on login and shows feedback", async ({ page }) => {
    await page.goto("/login");

    await page.getByPlaceholder("you@university.edu").fill("fake.user@example.com");
    await page.getByPlaceholder("••••••••").fill("wrongpassword123");
    await page.getByRole("button", { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(/invalid|error|something went wrong/i)).toBeVisible({ timeout: 15000 });
  });
});
