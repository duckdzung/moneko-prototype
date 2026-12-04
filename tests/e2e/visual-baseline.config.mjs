import { defineConfig } from '@playwright/test';
import base from './playwright.config.mjs';

const sizes = [[320, 844], [390, 844], [768, 1024], [1024, 768], [1440, 900], [390, 480]];
export default defineConfig({
  ...base,
  testMatch: 'visual-baseline.capture.mjs',
  outputDir: 'visual-baseline-results',
  reporter: 'list',
  timeout: 120000,
  use: { ...base.use, locale: 'vi-VN', deviceScaleFactor: 1, reducedMotion: 'reduce', screenshot: 'off' },
  projects: sizes.map(([width, height]) => ({
    name: width + 'x' + height,
    use: { browserName: 'chromium', viewport: { width, height } }
  }))
});
