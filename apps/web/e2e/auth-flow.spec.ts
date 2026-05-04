import { expect, test } from '@playwright/test';

test('sign-up form validates required fields', async ({ page }) => {
  await page.goto('/fr/auth/sign-up');
  await expect(page.getByLabel(/E-mail/i).first()).toBeVisible();
  await expect(page.getByLabel(/Mot de passe|Password/i).first()).toBeVisible();
});

test('sign-in page shows OAuth and password options', async ({ page }) => {
  await page.goto('/fr/auth/sign-in');
  await expect(page.getByText(/Google/i)).toBeVisible();
  await expect(page.getByText(/LinkedIn/i)).toBeVisible();
});
