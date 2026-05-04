import { expect, test } from '@playwright/test';

/**
 * Smoke: key public routes respond without 5xx (no API required).
 * Full happy-path (register → admin → profile → opportunity → contact) needs a running API + DB; use staging or local `pnpm dev` with `apps/api` + Postgres.
 */
test.describe('Public smoke', () => {
  test('splash and auth routes load', async ({ page }) => {
    const r1 = await page.goto('/fr');
    expect(r1?.ok()).toBeTruthy();
    const r2 = await page.goto('/fr/auth/sign-in');
    expect(r2?.ok()).toBeTruthy();
    await expect(page.getByRole('heading', { name: /Se connecter|Sign in|Giriş/i })).toBeVisible();
  });

  test('legal pages load', async ({ page }) => {
    const r = await page.goto('/fr/legal/privacy');
    expect(r?.ok()).toBeTruthy();
    await expect(page.locator('main')).toContainText(/politique|privacy|Gizlilik/i);
  });
});
