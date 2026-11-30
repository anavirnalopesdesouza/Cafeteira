import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'./e2e-pages',
  use:{baseURL:'http://127.0.0.1:4173' + (process.env.VITE_BASE_PATH || '/Cafeteira/'), channel:'chrome', screenshot:'only-on-failure'},
  webServer:{command:'node scripts/preview-pages.mjs', url:'http://127.0.0.1:4173' + (process.env.VITE_BASE_PATH || '/Cafeteira/'), reuseExistingServer:false},
});
