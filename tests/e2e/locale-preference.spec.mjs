import { expect, test } from '@playwright/test';
import { createMockLedgerStore } from '../../.test-build/mocks/ledger-store.js';

const storageKey = 'moneko.locale';
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const httpOrigin = 'http://127.0.0.1:4178';

test.use({ locale: 'en-US' });

const englishRoutes = [
  ['/', 'Overview', 'Recent transactions'],
  ['/transactions', 'Transactions'],
  ['/transactions/recurring', 'Transactions', 'Recurring transactions'],
  ['/accounts', 'Accounts', 'Cash'],
  ['/insights', 'Insights', 'Budgets'],
  ['/insights/reports', 'Insights', 'Reports'],
  ['/settings', 'Settings', 'Manage'],
  ['/settings/categories', 'Categories', 'Active categories'],
  ['/missing', 'Page not found', 'This page doesn’t exist'],
];

for (const [mode, origin = ''] of [['prototype'], ['HTTP', httpOrigin]]) {
  test(`DUC-34: ${mode} defaults to Vietnamese, remembers both languages and localizes every route`, async ({ page }) => {
    const html = page.locator('html');
    const main = page.getByRole('main');
    const preferences = () => page.evaluate(() => Object.entries(localStorage));
    const ledgerWrites = [];
    const now = Date.parse('2026-12-04T05:00:00Z');
    await page.clock.setFixedTime(new Date(now));
    page.on('request', request => {
      if (request.method() !== 'POST' || !new URL(request.url()).pathname.startsWith('/api/v1/')) return;
      // The prototype still runs its own startup/foreground recurrence sync.
      if (origin || request.postDataJSON()?.type !== 'recurring.sync') ledgerWrites.push(request.url());
    });
    if (origin) {
      const store = createMockLedgerStore(() => now);
      await page.route(`${origin}/api/v1/**`, route =>
        route.request().method() === 'GET' ? route.fulfill({ json: store.read() }) : route.fulfill({ status: 500 }));
    }

    await page.goto(`${origin}/settings`);
    expect(await page.evaluate(() => navigator.language)).toBe('en-US');
    await expect(heading(page, 'Cài đặt')).toBeVisible();
    await expect(html).toHaveAttribute('lang', 'vi');
    expect(await preferences()).toEqual([]);

    await expect(button(page, 'English')).toHaveAttribute('lang', 'en');
    await button(page, 'English').click();
    await expect(heading(page, 'Settings')).toBeVisible();
    await expect(html).toHaveAttribute('lang', 'en');
    expect(await preferences()).toEqual([[storageKey, 'en']]);

    await page.reload();
    await expect(heading(page, 'Settings')).toBeVisible();
    await expect(html).toHaveAttribute('lang', 'en');
    await page.locator('nav:visible').getByRole('button', { name: 'Transactions', exact: true }).click();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(heading(page, 'Transactions')).toBeVisible();

    for (const [path, title, subtitle] of englishRoutes) {
      await page.goto(`${origin}${path}`);
      await expect(main.getByRole('heading', { name: title, level: 1, exact: true })).toBeVisible();
      if (subtitle) await expect(main.getByRole('heading', { name: subtitle, exact: true })).toBeVisible();
      await expect(main).toHaveAttribute('lang', 'en');
      await expect(html).toHaveAttribute('lang', 'en');
    }

    await button(page, 'Settings').filter({ visible: true }).click();
    await expect(button(page, 'Tiếng Việt')).toHaveAttribute('lang', 'vi');
    await button(page, 'Tiếng Việt').click();
    await expect(heading(page, 'Cài đặt')).toBeVisible();
    await page.reload();
    await expect(heading(page, 'Cài đặt')).toBeVisible();
    await expect(html).toHaveAttribute('lang', 'vi');
    expect(await preferences()).toEqual([[storageKey, 'vi']]);
    expect(ledgerWrites).toEqual([]);
    if (origin) {
      expect(await page.evaluate(async () => ({
        controlled: navigator.serviceWorker.controller !== null,
        registrations: (await navigator.serviceWorker.getRegistrations()).length,
      }))).toEqual({ controlled: false, registrations: 0 });
    }
  });
}

test('DUC-34: prototype ignores an unsupported locale preference', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, 'en-US'), storageKey);
  await page.goto('/settings');
  await expect(heading(page, 'Cài đặt')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
});

test('DUC-34: denied locale storage falls back to Vietnamese without disabling the language switch', async ({ page }) => {
  await page.addInitScript(key => {
    for (const method of ['getItem', 'setItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (name, ...values) {
        if (name === key) throw new DOMException('Denied by test', 'SecurityError');
        return original.call(this, name, ...values);
      };
    }
  }, storageKey);
  await page.goto('/settings');
  await expect(heading(page, 'Cài đặt')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await button(page, 'English').click();
  await expect(heading(page, 'Settings')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('DUC-34: saved English applies to prototype loading and failure before the provider mounts', async ({ page }) => {
  await page.addInitScript(key => {
    localStorage.setItem(key, 'en');
    // Hold the first mock registration until the loading copy has been observed.
    const release = new Promise(resolve => window.addEventListener('test:fail-mock-startup', resolve, { once: true }));
    navigator.serviceWorker.register = async () => {
      await release;
      throw new Error('Synthetic mock registration failure');
    };
  }, storageKey);
  await page.goto('/');
  const html = page.locator('html');
  const main = page.getByRole('main');
  const loading = main.getByRole('status');
  await expect(loading).toHaveText('Loading data…');
  await expect(main).toHaveAttribute('lang', 'en');
  await expect(html).toHaveAttribute('lang', 'en');

  await page.evaluate(() => window.dispatchEvent(new Event('test:fail-mock-startup')));
  await expect(heading(page, 'Could not connect to your data')).toBeVisible();
  await expect(button(page, 'Try again')).toBeVisible();
  await expect(main).toHaveAttribute('lang', 'en');
  await expect(html).toHaveAttribute('lang', 'en');
});
