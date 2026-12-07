import { test, expect } from '@playwright/test';

const exact = name => ({ name, exact: true });
const button = (scope, name) => scope.getByRole('button', exact(name));
const nav = (page, name) => button(page.locator('nav:visible'), name);
const label = (scope, name) => scope.getByLabel(name, { exact: true });
const text = (scope, value) => scope.getByText(value, { exact: true });
const note = 'QA Hẹn khám định kỳ';

const vi = {
  locale: 'vi', transactions: 'Giao dịch', tab: 'Định kỳ',
  heading: 'Giao dịch định kỳ', list: 'Danh sách định kỳ', detail: 'Chi tiết định kỳ', close: 'Đóng',
  amount: '20.000.000 ₫', start: '01/12/2026',
};
const en = {
  locale: 'en', transactions: 'Transactions', tab: 'Recurring',
  heading: 'Recurring transactions', list: 'Recurring rules', detail: 'Recurring rule details', close: 'Close',
  amount: '20,000,000 VND', start: '12/01/2026',
};

async function openRecurring(page, copy) {
  await expect(page.locator('html')).toHaveAttribute('lang', copy.locale);
  await nav(page, copy.transactions).click();
  await button(page, copy.tab).click();
  await expect(page.getByRole('heading', exact(copy.heading))).toBeVisible();
  const list = page.getByRole('region', exact(copy.list));
  await expect(list).toBeVisible();
  expect(await list.evaluate(node => node.closest('[lang]')?.lang)).toBe(copy.locale);
  return list;
}

async function checkSeedRule(page, list, copy) {
  const salary = list.getByRole('button').filter({ has: text(page, 'Lương') });
  await expect(text(salary, `+${copy.amount}`)).toBeVisible();
  await salary.click();
  const detail = page.getByRole('dialog', exact(copy.detail));
  for (const value of ['Lương', 'Ngân hàng', 'Lương hàng tháng', copy.amount, copy.start]) {
    await expect(text(detail, value)).toBeVisible();
  }
  await button(detail, copy.close).click();
  await expect(detail).toHaveCount(0);
}

test('DUC-33: Recurring localizes without changing rule commands or generated transactions', async ({ page }) => {
  // December 4 in Vietnam while it is still December 3 in UTC.
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/api/v1/ledger/commands') return;
    const body = request.postDataJSON();
    // Bootstrap and focus may independently run the recurring scheduler.
    if (body.type !== 'recurring.sync') writes.push(body);
  });

  await page.goto('/');
  await checkSeedRule(page, await openRecurring(page, vi), vi);
  await button(page, 'Cài đặt').filter({ visible: true }).click();
  await button(page, 'English preview').click();
  const list = await openRecurring(page, en);
  await checkSeedRule(page, list, en);
  expect(writes).toEqual([]);

  await button(page.getByRole('main'), 'Add').click();
  const form = page.getByRole('dialog', exact('Recurring rule'));
  await expect(form.getByRole('heading', exact('Add recurring'))).toBeVisible();
  await button(form, 'Expense').click();
  const start = label(form, 'Start date');
  await expect(start).toHaveValue('2026-12-04');
  await label(form, 'Amount').fill('125000');
  await form.getByRole('combobox', exact('Account')).click();
  await form.getByRole('option', exact('Tiền mặt')).click();
  await button(form, 'Category Choose a category').click();
  await form.getByRole('textbox', exact('Search categories')).fill('Y tế');
  await button(form, 'Y tế').click();
  const noteField = form.getByRole('textbox', exact('Note (optional)'));
  await noteField.fill(note);
  const interval = label(form, 'Repeat every');
  await interval.fill('0');
  await button(form, 'Day').click();
  await start.fill('2026-12-02');
  await label(form, 'End date (optional)').fill('2026-12-08');
  await button(form, 'Save rule').click();
  await expect(form.getByRole('alert')).toHaveText('Check the repeat interval, start date, and end date.');
  expect(writes).toEqual([]);
  await interval.fill('1');

  const promptPromise = page.waitForEvent('dialog');
  const closeAction = button(form, 'Close').click();
  const prompt = await promptPromise;
  await prompt.dismiss();
  await closeAction;
  expect(prompt.message()).toBe('Discard unsaved changes?');
  await expect(noteField).toHaveValue(note);
  await expect(start).toHaveValue('2026-12-02');
  expect(writes).toEqual([]);

  await button(form, 'Save rule').click();
  await expect(form.getByRole('heading', exact('Past occurrences'))).toBeVisible();
  const chosen = form.getByRole('checkbox', exact('12/02/2026 · 125,000 VND'));
  const skipped = form.getByRole('checkbox', exact('12/03/2026 · 125,000 VND'));
  await expect(chosen).not.toBeChecked();
  await expect(skipped).not.toBeChecked();
  await expect(button(form, 'Confirm (0 past occurrences)')).toBeVisible();
  await chosen.check();
  expect(writes).toEqual([]);
  await button(form, 'Confirm (1 past occurrence)').click();
  await expect(form).toHaveCount(0);

  const id = writes[0]?.action?.rule?.id;
  expect(id).toMatch(/^rule-/);
  const create = {
    type: 'rule.action',
    action: {
      type: 'create',
      rule: {
        id, kind: 'expense', amount: 125000, account: 'cash-1', target: 'bank-1',
        category: 'e051', fee: 0, feeCategory: 'e101', note, interval: 1, unit: 'day',
        start: '2026-12-02', end: '2026-12-08',
      },
      selected: ['2026-12-02'],
    },
  };
  expect(writes).toEqual([create]);

  const createdRule = list.getByRole('button').filter({ has: text(page, 'Y tế') });
  await createdRule.click();
  const detail = page.getByRole('dialog', exact(en.detail));
  for (const value of ['Sức khỏe / Y tế', 'Tiền mặt', note, '125,000 VND', '12/05/2026']) {
    await expect(text(detail, value)).toBeVisible();
  }
  await expect(button(detail, '12/04/2026 · Recorded')).toBeVisible();
  await expect(button(detail, '12/02/2026 · Recorded')).toBeVisible();
  await expect(button(detail, '12/03/2026 · Recorded')).toHaveCount(0);
  await button(detail, 'Pause').click();
  await expect(text(detail, 'Paused')).toBeVisible();
  await button(detail, 'Resume').click();
  await expect(text(detail, 'Active')).toBeVisible();
  const pause = { type: 'rule.action', action: { type: 'pause', id } };
  const resume = { type: 'rule.action', action: { type: 'resume', id } };

  const deleteRule = button(detail, 'Delete rule');
  const confirmTitle = detail.getByRole('heading', exact('Delete this rule?'));
  await deleteRule.click();
  await expect(confirmTitle).toBeVisible();
  await button(detail, 'Cancel').click();
  await expect(confirmTitle).toHaveCount(0);
  await expect(detail).toBeVisible();
  expect(writes).toEqual([create, pause, resume]);

  await deleteRule.click();
  await button(detail, 'Confirm deletion').click();
  await expect(detail).toHaveCount(0);
  await expect(createdRule).toHaveCount(0);
  const remove = { type: 'rule.action', action: { type: 'delete', id } };

  // Deleting the rule must keep today's row and only the opted-in past occurrence.
  await button(page, 'History').click();
  const history = page.getByRole('region', exact('Transaction list'));
  await page.getByRole('textbox', exact('Search notes')).fill(note);
  await expect(history.locator('[data-transaction-id]')).toHaveCount(2);
  for (const date of ['2026-12-02', '2026-12-04']) {
    const row = history.locator(`[data-transaction-id="recurring:${id}:${date}"]`);
    await expect(row).toContainText(note);
    await expect(row).toContainText('−125,000 VND');
  }
  expect(writes).toEqual([create, pause, resume, remove]);
});
