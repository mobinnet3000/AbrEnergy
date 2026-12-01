import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './',
  testMatch: 'phase-18-energy-card.spec.ts',
  timeout: 120000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        viewport: { width: 1440, height: 950 },
      },
    },
  ],
});
