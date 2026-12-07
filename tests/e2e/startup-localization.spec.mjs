import { expect, test } from '@playwright/test';
import { createMockLedgerStore } from '../../.test-build/mocks/ledger-store.js';

test('DUC-34: default startup failure keeps the Vietnamese copy on retry', async ({ page }) => {
  const origin = 'http://127.0.0.1:4178';
  let reads = 0;
  let failRetry;
  const retryResponse = new Promise(resolve => { failRetry = resolve; });
  await page.route(`${origin}/api/v1/ledger`, async route => {
    reads += 1;
    if (reads === 2) await retryResponse;
    await route.fulfill({ status: 503, json: { message: 'Not shown to the user' } });
  });

  await page.goto(origin);
  const main = page.getByRole('main');
  const title = main.getByRole('heading', { name: 'Không thể kết nối dữ liệu', exact: true });
  const retry = main.getByRole('button', { name: 'Thử lại', exact: true });
  const description = 'Kiểm tra cấu hình API hoặc kết nối mạng. Không tự động chuyển sang dữ liệu mẫu.';

  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(title).toBeVisible();
  await expect(main.getByRole('alert')).toHaveText(description);
  expect(reads).toBe(1);
  try {
    await retry.click();
    await expect(main.getByRole('status')).toHaveText('Đang tải dữ liệu…');
    await expect.poll(() => reads).toBe(2);
  } finally {
    failRetry();
  }
  await expect(title).toBeVisible();
  await expect(main.getByRole('alert')).toHaveText(description);
  expect(reads).toBe(2);
});

test('DUC-34: HTTP startup and retry use saved English and only boot after a successful read', async ({ page }) => {
  const origin = 'http://127.0.0.1:4178';
  const snapshot = createMockLedgerStore(() => Date.parse('2026-12-04T05:00:00Z')).read();
  await page.addInitScript(() => localStorage.setItem('moneko.locale', 'en'));
  const methods = [];
  let failFirstRead;
  let finishRetry;
  const firstResponse = new Promise(resolve => { failFirstRead = resolve; });
  const retryResponse = new Promise(resolve => { finishRetry = resolve; });
  await page.route(`${origin}/api/v1/**`, async route => {
    const method = route.request().method();
    methods.push(method);
    if (method !== 'GET') return route.fulfill({ status: 500 });
    if (methods.length === 1) {
      await firstResponse;
      return route.fulfill({ status: 503 });
    }
    await retryResponse;
    return route.fulfill({ json: snapshot });
  });

  const html = page.locator('html');
  const main = page.getByRole('main');
  const loading = main.getByRole('status');
  const title = (name) => main.getByRole('heading', { name, exact: true, level: 1 });
  try {
    await page.goto(`${origin}/settings`);
    await expect(loading).toHaveText('Loading data…');
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(main).toHaveAttribute('lang', 'en');
    await expect.poll(() => methods).toEqual(['GET']);

    failFirstRead();
    await expect(title('Could not connect to your data')).toBeVisible();
    await expect(main.getByRole('alert')).toHaveText('Check the API configuration or your network connection. The app will not switch to sample data automatically.');
    await expect(title('Settings')).toHaveCount(0);
    expect(methods).toEqual(['GET']);

    await main.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(loading).toHaveText('Loading data…');
    await expect(main).toHaveAttribute('lang', 'en');
    await expect.poll(() => methods).toEqual(['GET', 'GET']);
  } finally {
    failFirstRead();
    finishRetry();
  }
  await expect(title('Settings')).toBeVisible();
  await expect(html).toHaveAttribute('lang', 'en');
  expect(methods).toEqual(['GET', 'GET']);
});
