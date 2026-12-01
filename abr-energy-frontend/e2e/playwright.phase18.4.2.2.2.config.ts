import path from 'path';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './',
  testMatch: 'phase-18-4-2-2-2-security-e2e.spec.ts',
  timeout: 180000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../../docs/reports/phase-18.4.2.2.2.2/evidence/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  webServer: {
    command: 'npx next start -p 3001',
    cwd: path.resolve(__dirname, '..'),
    url: 'http://localhost:3001/fa/calculator',
    reuseExistingServer: false,
    timeout: 60000,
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
