import { test, expect } from '@playwright/test';
import { createMockLedgerStore } from '../../.test-build/mocks/ledger-store.js';

const dialog = page => page.getByRole('dialog');
const nav = (page, name) => page.locator('nav:visible').getByRole('button', { name, exact: true });

test('DUC-27: standard HTTP build does not offer the English preview', async ({ page }) => {
  const origin = 'http://127.0.0.1:4178';
  const store = createMockLedgerStore(() => Date.parse('2026-12-04T05:00:00Z'));
  await page.route(`${origin}/api/v1/ledger`, route => route.fulfill({ json: store.read() }));
  await page.goto(`${origin}/settings`);
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('button', { name: 'English preview' })).toHaveCount(0);
});

test('DUC-27: locale preview keeps transaction payloads and dirty drafts across desktop and narrow mobile', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const transactionSaves = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || !request.url().endsWith('/api/v1/ledger/commands')) return;
    const body = request.postDataJSON();
    if (body.type === 'transaction.save') transactionSaves.push(body);
  });

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await expect(nav(page, 'Tổng quan')).toHaveAttribute('aria-current', 'page');

  // Toggle locale via Settings and navigate in-app to preserve the provider/session.
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('button', { name: 'Cài đặt', exact: true }).filter({ visible: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'English preview', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await nav(page, 'Transactions').click();
  await expect(page).toHaveURL(/\/transactions$/);
  await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
  await expect(nav(page, 'Transactions')).toHaveAttribute('aria-current', 'page');

  await page.getByRole('button', { name: 'Add transaction', exact: true }).filter({ visible: true }).first().click();
  const form = dialog(page);
  const amount = form.getByLabel('Amount', { exact: true });
  const note = form.getByRole('textbox', { name: 'Note (optional)', exact: true });
  await expect(form).toHaveAccessibleName('Add transaction');
  if (testInfo.project.name === 'mobile') await expect(form.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
  else await expect(amount).toBeFocused();
  await expect(form.getByRole('button', { name: 'Expense', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(form.getByRole('combobox', { name: 'Account', exact: true })).toBeVisible();
  await expect(form.getByRole('button', { name: /^Category / })).toBeVisible();
  await expect(form.getByLabel('Transaction date', { exact: true })).toHaveValue('2026-12-04');
  await expect(form.getByRole('button', { name: 'Today', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(note).toBeVisible();

  // Invalid form submission preserves typed values and dispatches no save command.
  await amount.fill('0');
  await note.fill('Localization payload QA');
  await form.getByRole('button', { name: 'Save transaction', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('amount');
  await expect(amount).toHaveValue('0');
  await expect(note).toHaveValue('Localization payload QA');
  expect(transactionSaves).toHaveLength(0);

  await form.getByRole('button', { name: /^Category / }).click();
  await form.getByRole('textbox', { name: 'Search categories' }).fill('Bữa ăn');
  await form.locator('.mk-category-panel').getByRole('button', { name: 'Bữa ăn', exact: true }).click();
  await amount.fill('45000');

  // A cancelled modal dismissal and cancelled browser-Back both retain the draft.
  const closePrompt = page.waitForEvent('dialog');
  const close = form.getByRole('button', { name: 'Close', exact: true }).click();
  const closeConfirmation = await closePrompt;
  expect(closeConfirmation.message()).toBe('Discard unsaved changes?');
  await closeConfirmation.dismiss();
  await close;
  await expect(amount).toHaveValue('45,000');
  await expect(note).toHaveValue('Localization payload QA');

  const backPrompt = page.waitForEvent('dialog');
  const back = page.goBack();
  const backConfirmation = await backPrompt;
  expect(backConfirmation.message()).toBe('Discard unsaved changes?');
  await backConfirmation.dismiss();
  await back;
  await expect(page).toHaveURL(/\/transactions$/);
  await expect(form).toBeVisible();
  await expect(amount).toHaveValue('45,000');
  await expect(note).toHaveValue('Localization payload QA');
  expect(transactionSaves).toHaveLength(0);

  await form.getByRole('button', { name: 'Save transaction', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Sample transaction saved');
  await expect.poll(() => transactionSaves.length).toBe(1);
  const { id, ...saveWithoutDynamicId } = transactionSaves[0];
  expect(id).toMatch(/^tx-/);
  expect(saveWithoutDynamicId).toEqual({
    type: 'transaction.save',
    draft: {
      kind: 'expense', amount: 45000, account: 'cash-1', target: 'bank-1', category: 'e011',
      date: '2026-12-04', fee: 0, feeCategory: 'e101', note: 'Localization payload QA',
    },
  });

  // Restore Vietnamese in-app; never reload, so mock state and locale state survive.
  await page.getByRole('button', { name: 'Settings', exact: true }).filter({ visible: true }).click();
  await page.getByRole('button', { name: 'Tiếng Việt', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible();
  await nav(page, 'Giao dịch').click();
  await expect(page).toHaveURL(/\/transactions$/);
  await expect(page.getByRole('heading', { name: 'Giao dịch', exact: true })).toBeVisible();
  await expect(nav(page, 'Giao dịch')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  expect(transactionSaves).toHaveLength(1);
  expect(transactionSaves[0].id).toBe(id);
});
