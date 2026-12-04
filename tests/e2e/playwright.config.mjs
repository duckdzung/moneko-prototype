import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } }
  ],
  webServer: [
    {
      // Separate real-mode test build; never change the default artifact or enable MSW.
      command: 'yarn vite build --outDir dist-http-test && yarn preview --outDir dist-http-test --host 127.0.0.1 --port 4178 --strictPort',
      env: { VITE_API_ORIGIN: 'http://127.0.0.1:4178' },
      cwd: fileURLToPath(new URL('../..', import.meta.url)),
      url: 'http://127.0.0.1:4178',
      reuseExistingServer: false,
      timeout: 90000
    },
    {
      command: 'yarn preview --host 127.0.0.1 --port 4173 --strictPort',
      cwd: fileURLToPath(new URL('../..', import.meta.url)),
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 30000
    },
    {
      command: 'yarn preview --outDir dist-real --host 127.0.0.1 --port 4175 --strictPort',
      cwd: fileURLToPath(new URL('../..', import.meta.url)),
      url: 'http://127.0.0.1:4175',
      reuseExistingServer: false,
      timeout: 30000
    },
    {
      command: 'yarn dev --host 127.0.0.1 --port 4174 --strictPort',
      cwd: fileURLToPath(new URL('../..', import.meta.url)),
      url: 'http://127.0.0.1:4174/src/shared/ui/catalog.html',
      reuseExistingServer: false,
      timeout: 30000
    }
  ]
});
