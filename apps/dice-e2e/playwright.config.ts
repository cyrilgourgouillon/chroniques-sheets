import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4175/chroniques-sheets/dice/';

export default defineConfig({
  testDir: '.',
  forbidOnly: !!process.env.CI,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL,
    // The journeys are told in French, which an English browser would not open in.
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: {
    cwd: '../..',
    command: 'npm run build:dice && npm run preview:dice -- --host 127.0.0.1 --port 4175 --strictPort',
    url: baseURL,
    timeout: 120_000,
  },
});
