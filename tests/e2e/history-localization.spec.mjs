import { test, expect } from '@playwright/test';

const exact = name => ({ name, exact: true });
const nav = (page, name) => page.locator('nav:visible').getByRole('button', exact(name));
const language = locator => locator.evaluate(node => node.closest('[lang]')?.lang);
const coffeeId = 'seed-tx-1';
const vi = {
  locale: 'vi', page: 'Giao dịch', history: 'Lịch sử', list: 'Danh sách giao dịch',
  today: 'Hôm nay, 04/12/2026', date: '04/12/2026', amount: '−45.000 ₫',
  income: '20.000.000 ₫', spending: '600.000 ₫',
  detail: 'Chi tiết giao dịch', close: 'Đóng chi tiết',
  fields: ['Tài khoản', 'Danh mục', 'Ngày giao dịch', 'Ghi chú'],
  rowName: /^Xem chi tiết Đồ uống.*Tiền mặt · Cà phê sáng.*−45\.000 ₫$/,
};
const en = {
  locale: 'en', page: 'Transactions', history: 'History', list: 'Transaction list',
  today: 'Today, 12/04/2026', date: '12/04/2026', amount: '−45,000 VND',
  income: '20,000,000 VND', spending: '600,000 VND',
  detail: 'Transaction details', close: 'Close details',
  fields: ['Account', 'Category', 'Transaction date', 'Note'],
  rowName: /^View details Đồ uống.*Tiền mặt · Cà phê sáng.*−45,000 VND$/,
};

async function checkHistory(page, copy) {
  await expect(page.locator('html')).toHaveAttribute('lang', copy.locale);
  await expect(page).toHaveURL(url => url.pathname === '/transactions');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', exact(copy.page))).toBeVisible();
  await expect(nav(page, copy.page)).toHaveAttribute('aria-current', 'page');
  await expect(main.getByRole('button', exact(copy.history))).toBeVisible();
  const list = main.getByRole('region', exact(copy.list));
  await expect(list).toHaveAttribute('tabindex', '0');
  expect(await language(list)).toBe(copy.locale);
  await expect(list.getByRole('heading', exact(copy.today))).toBeVisible();
  await expect(list.locator('[data-transaction-id]')).toHaveCount(5);
  for (const total of [copy.income, copy.spending]) {
    await expect(main.getByText(total, { exact: true })).toBeVisible();
  }
  const coffee = list.getByRole('button', { name: copy.rowName });
  await expect(coffee).toHaveAttribute('data-transaction-id', coffeeId);
  return { main, list, coffee };
}

async function openCoffee(page, coffee, copy) {
  // Open by keyboard to check both initial focus and restoration to the actual row.
  await coffee.press('Enter');
  const detail = page.getByRole('dialog', exact(copy.detail));
  await expect(detail.getByRole('heading', exact(copy.detail))).toBeVisible();
  expect(await language(detail)).toBe(copy.locale);
  for (const text of [...copy.fields, 'Tiền mặt', 'Ăn uống / Đồ uống', 'Cà phê sáng', copy.date, copy.amount]) {
    await expect(detail.getByText(text, { exact: true })).toBeVisible();
  }
  const close = detail.getByRole('button', exact(copy.close));
  await expect(close).toBeFocused();
  return { detail, close };
}

test('DUC-31: History localizes filters and details without changing data or delete commands', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  // December 4 in Vietnam while still December 3 in UTC.
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/api/v1/ledger/commands') return;
    const body = request.postDataJSON();
    // Bootstrap and the background scheduler can sync recurring rules independently.
    if (body.type !== 'recurring.sync') writes.push(body);
  });

  await page.goto('/');
  await nav(page, vi.page).click();
  const vietnamese = await checkHistory(page, vi);
  const vietnameseDetail = await openCoffee(page, vietnamese.coffee, vi);
  await vietnameseDetail.close.click();
  await expect(vietnameseDetail.detail).toHaveCount(0);
  await expect(vietnamese.coffee).toBeFocused();

  // Toggle preview in the same session so the seed and its IDs do not reset.
  await page.getByRole('button', exact('Cài đặt')).filter({ visible: true }).click();
  await page.getByRole('button', exact('English preview')).click();
  await nav(page, en.page).click();
  const { main, list, coffee } = await checkHistory(page, en);
  const rows = list.locator('[data-transaction-id]');
  const filterTrigger = main.getByRole('button', exact('Filters'));
  await filterTrigger.click();
  const filters = page.getByRole('dialog', exact('Transaction filters'));
  await expect(filters).toBeFocused();
  await filters.getByRole('button', exact('Custom date range')).click();
  const start = filters.getByLabel('From date', { exact: true });
  const end = filters.getByLabel('To date', { exact: true });
  await expect(start).toHaveValue('2026-12-04');
  await expect(end).toHaveValue('2026-12-04');
  const apply = filters.getByRole('button', exact('Apply'));
  await start.fill('2026-12-05');
  await expect(filters.getByRole('alert')).toHaveText('Choose a valid date range.');
  await expect(apply).toBeDisabled();
  await start.fill('2026-12-04');
  await apply.click();
  await expect(filters).toHaveCount(0);
  await expect(main.getByRole('button', exact('Filters, 1 condition'))).toBeFocused();
  await expect(rows).toHaveCount(2);
  await expect(coffee).toBeVisible();
  await expect(main.getByText('130,000 VND', { exact: true })).toBeVisible();

  const search = main.getByRole('textbox', exact('Search notes'));
  await search.fill('DUC-31 no matching seed note');
  await expect(rows).toHaveCount(0);
  await expect(list.getByRole('heading', exact('No matching transactions'))).toBeVisible();
  await list.getByRole('button', exact('Clear filters and search')).click();
  await expect(search).toHaveValue('');
  await expect(filterTrigger).toHaveAttribute('aria-expanded', 'false');
  await expect(rows).toHaveCount(5);

  const { detail } = await openCoffee(page, coffee, en);
  const remove = detail.getByRole('button', exact('Delete transaction'));
  await remove.click();
  const confirmation = detail.getByRole('alert');
  const confirm = confirmation.getByRole('button', exact('Confirm deletion'));
  await expect(confirmation.getByRole('heading', exact('Delete this transaction?'))).toBeVisible();
  await expect(confirm).toBeVisible();
  await confirmation.getByRole('button', exact('Cancel')).click();
  await expect(confirmation).toHaveCount(0);
  await expect(detail).toBeVisible();
  await expect(rows).toHaveCount(5);
  expect(writes).toEqual([]);

  await remove.click();
  await confirm.click();
  await expect(detail).toHaveCount(0);
  await expect(rows).toHaveCount(4);
  await expect(list.locator(`[data-transaction-id="${coffeeId}"]`)).toHaveCount(0);
  await expect(main.getByText('555,000 VND', { exact: true })).toBeVisible();
  await expect(list).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('Sample transaction deleted');
  expect(writes).toEqual([{ type: 'transaction.delete', id: coffeeId }]);
});
