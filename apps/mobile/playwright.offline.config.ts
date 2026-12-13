import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e-offline',
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4201', ...devices['Desktop Chrome'] },
  projects: [{ name: 'chromium-production', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/serve-production.mjs',
    url: 'http://127.0.0.1:4201',
    reuseExistingServer: !process.env['CI'],
    timeout: 10_000,
  },
});
