import { defineConfig, devices } from '@playwright/test';

// The review recording (S21): one worker, Chromium only. Output stays outside reports/ because every verify wipes it.
export default defineConfig({
  testDir: 'tests/review',
  outputDir: 'build/review-tmp',
  workers: 1,
  fullyParallel: false,
  timeout: 600_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['junit', { outputFile: process.env.REVIEW_JUNIT ?? 'build/review-junit.xml' }]],
  projects: [{ name: 'chromium', use: { ...devices['Pixel 7'] } }],
});
