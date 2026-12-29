import { defineConfig } from '@playwright/test';
import path from 'node:path';

const artifacts = path.resolve(process.env.ARTIFACTS || '../artifacts', 'smoke');
export default defineConfig({
  testDir: '.',
  testMatch: 'smoke.spec.mjs',
  // Isolated tests; one worker on the shared software-WebGL runner to avoid GPU contention.
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  forbidOnly: true,
  outputDir: path.join(artifacts, 'results'),
  reporter: [['line'], ['json', {outputFile: path.join(artifacts, 'playwright-result.json')}],
    ['html', {outputFolder: path.join(artifacts, 'report'), open: 'never'}]],
  use: {
    baseURL: process.env.BASE_URL || 'http://web/',
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
