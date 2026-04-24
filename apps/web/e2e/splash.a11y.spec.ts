import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('splash page passes axe accessibility checks', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
});

test('sign-in form passes axe accessibility checks', async ({ page }) => {
  await page.goto('/auth/sign-in');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
});
