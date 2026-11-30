import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  use: { baseURL: 'http://127.0.0.1:5173', channel: 'chrome', screenshot: 'only-on-failure', launchOptions: { args: ['--disable-extensions'] } },
  webServer: { command: 'node scripts/dev.mjs --strictPort', url: 'http://127.0.0.1:5173', reuseExistingServer: !process.env.CI },
});
