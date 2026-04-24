import { expect, test } from '@playwright/test';

test('splash page renders network name and CTAs', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText(/Alumni 2iE/i);
  await expect(page.getByRole('link', { name: /rejoindre|join/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /se connecter|sign in/i })).toBeVisible();
});
