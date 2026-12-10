import { defineConfig } from '@playwright/test';

const baseURL = process.env.ATLAS_TEST_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: process.env.ATLAS_TEST_URL ? undefined : {
    command: 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
