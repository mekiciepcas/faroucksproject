import path from 'path';

import { defineConfig, devices } from '@playwright/test';

/** Monorepo root (apps/web -> ../..) so CI can run `pnpm dev:web` from the workspace root. */
const monorepoRoot = path.resolve(__dirname, '../..');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'a11y', testMatch: /.*\.a11y\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
  ],
  // CI: start only Next (not Expo). API-dependent tests must start the API separately or mock.
  webServer: process.env.CI
    ? {
        command: 'pnpm dev:web',
        cwd: monorepoRoot,
        url: 'http://localhost:3000',
        reuseExistingServer: false,
        timeout: 120_000,
      }
    : undefined,
});
