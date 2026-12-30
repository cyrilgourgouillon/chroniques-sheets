import { defineConfig, devices } from '@playwright/test';

/**
 * Test the built app so the same run covers its production base path and service worker.
 * Keep desktop and mobile isolated in their own browser projects.
 */
export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // The dice are drawn in software: more browsers than that would only wait for each other.
  workers: process.env.CI ? 2 : '35%',
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../../playwright-report' }]],
  // Machines without a graphics card draw the dice in software, which slows the throws down.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: '../../test-results',
  use: {
    baseURL: 'http://127.0.0.1:4174/chroniques-sheets/',
    // The journeys are told in French, which an English browser would not open in.
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // The dice need WebGL, which machines without a graphics card draw in software.
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-mobile',
      // A finger, a small screen, one chapter at a time: only what they change.
      grepInvert: /@any-screen/,
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    cwd: '../..',
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174/chroniques-sheets/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
