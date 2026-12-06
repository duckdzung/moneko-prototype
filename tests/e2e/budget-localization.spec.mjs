import { test, expect } from '@playwright/test';

const dialog = page => page.getByRole('dialog');
const nav = (page, name) => page.locator('nav:visible').getByRole('button', { name, exact: true });

test('DUC-29: budget localization preserves draft protection, confirmations and payload', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const saves = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || !request.url().endsWith('/api/v1/ledger/commands')) return;
    const body = request.postDataJSON();
    if (body.type === 'budget.action') saves.push(body.change);
  });

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await nav(page, 'Phân tích').click();
  await expect(page.getByRole('heading', { name: 'Ngân sách', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).filter({ visible: true }).click();
  await page.getByRole('button', { name: 'English preview', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await nav(page, 'Insights').click();
  await expect(page.getByRole('heading', { name: 'Budgets', exact: true })).toBeVisible();
  await expect(page.getByText('No budgets for this period', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Add budget', exact: true }).click();
  const form = dialog(page);
  await expect(form).toHaveAccessibleName('Add budget');
  await form.getByLabel('Budget name', { exact: true }).fill('QA Ăn uống');
  await form.getByLabel('Limit (VND)', { exact: true }).fill('150000');
  await form.getByRole('radio', { name: 'Choose accounts', exact: true }).check();
  await form.getByRole('checkbox', { name: 'Tiền mặt', exact: true }).check();
  await form.getByRole('radio', { name: 'Choose categories', exact: true }).check();
  await form.getByRole('button', { name: 'Save budget', exact: true }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  expect(saves).toHaveLength(0);
  await expect(form.getByLabel('Budget name', { exact: true })).toHaveValue('QA Ăn uống');
  await form.getByRole('radio', { name: 'All categories', exact: true }).check();
  const closePrompt = page.waitForEvent('dialog');
  const closeAction = form.getByRole('button', { name: 'Close', exact: true }).click();
  const closeConfirmation = await closePrompt;
  expect(closeConfirmation.message()).toBe('Discard unsaved changes?');
  await closeConfirmation.dismiss();
  await closeAction;
  await expect(form.getByLabel('Budget name', { exact: true })).toHaveValue('QA Ăn uống');
  await expect(form.getByLabel('Limit (VND)', { exact: true })).toHaveValue('150.000');
  await form.getByRole('button', { name: 'Save budget', exact: true }).click();
  await expect(form).toHaveCount(0);

  const budgetCard = page.locator('[data-budget-id]').filter({ hasText: 'QA Ăn uống' });
  await expect(budgetCard).toContainText('QA Ăn uống');
  await budgetCard.getByRole('button', { name: /Details/ }).click();
  const detail = dialog(page);
  await expect(detail).toHaveAccessibleName('Budget details: QA Ăn uống');
  await detail.getByRole('button', { name: 'Edit budget', exact: true }).click();
  const edit = dialog(page);
  await edit.getByLabel('Limit (VND)', { exact: true }).fill('200000');
  await edit.getByRole('button', { name: 'Save budget', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Budget details: QA Ăn uống');
  await expect(dialog(page)).toContainText('200.000 ₫');
  await expect.poll(() => saves.length).toBe(2);
  expect(saves.map(({ id, ...body }) => body)).toEqual([
    { action: 'create', draft: { name: 'QA Ăn uống', limit: 150000, filter: { accounts: { mode: 'selected', ids: ['cash-1'] }, categories: { mode: 'all' } }, cycle: 'month', repeating: true } },
    { action: 'edit', config: { name: 'QA Ăn uống', limit: 200000, filter: { accounts: { mode: 'selected', ids: ['cash-1'] }, categories: { mode: 'all' } } } },
  ]);
  expect(saves[0].id).toMatch(/^budget-/);
  expect(saves[1].id).toBe(saves[0].id);

  for (const [buttonName, expectedMessage] of [
    ['Stop repeating', 'Stop this budget from repeating? The current period and its history will be kept.'],
    ['Delete budget', 'Delete this budget and its entire period history? Transactions and balances will not change. This cannot be undone.'],
  ]) {
    const confirmation = page.waitForEvent('dialog');
    const action = detail.getByRole('button', { name: buttonName, exact: true }).click();
    const prompt = await confirmation;
    expect(prompt.message()).toBe(expectedMessage);
    await prompt.dismiss();
    await action;
    await expect(detail).toBeVisible();
    expect(saves).toHaveLength(2);
  }
  await detail.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('button', { name: 'Settings', exact: true }).filter({ visible: true }).click();
  await page.getByRole('button', { name: 'Tiếng Việt', exact: true }).click();
  await nav(page, 'Phân tích').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Ngân sách', exact: true })).toBeVisible();
  await expect(page.locator('[data-budget-id]').filter({ hasText: 'QA Ăn uống' })).toBeVisible();
  expect(saves).toHaveLength(2);
});
