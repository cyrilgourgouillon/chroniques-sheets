import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4176/chroniques-sheets/portraits/';

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : '35%',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    // A finger and a small screen: only what they change.
    { name: 'mobile', grepInvert: /@any-screen/, use: devices['Pixel 7'] },
  ],
  webServer: {
    cwd: '../..',
    command: 'npm run build:portraits && npm run preview:portraits -- --host 127.0.0.1 --port 4176 --strictPort',
    url: baseURL,
    timeout: 120_000,
  },
});
