import { test, expect } from '@playwright/test';

const exact = name => ({ name, exact: true });
const nav = (page, name) => page.locator('nav:visible').getByRole('button', exact(name));
const budgetName = 'QA Chi tiêu tháng 12';

const vi = {
  lang: 'vi', overview: 'Tổng quan',
  balance: 'Tổng số dư', balanceSummary: '3 tài khoản · Số dư hiện tại',
  income: 'Thu nhập', spending: 'Chi tiêu', month: 'Tháng này',
  budgets: 'Ngân sách', budgetHint: 'Ngân sách trong kỳ hiện tại',
  noBudgets: 'Chưa có ngân sách trong kỳ.', createBudget: 'Tạo ngân sách',
  recent: 'Giao dịch gần đây', recentHint: '5 giao dịch mới nhất',
  viewAll: 'Xem tất cả', viewAllBudgets: 'Xem tất cả ngân sách', viewAllTransactions: 'Xem tất cả giao dịch',
  transactions: 'Giao dịch',
  coffeeRow: /^Xem chi tiết Đồ uống.*Tiền mặt · Cà phê sáng · 04\/12.*−45\.000 ₫$/,
  progress: 'Trong hạn mức · 37,5%', remaining: 'Còn 1.000.000 ₫',
};

const en = {
  lang: 'en', overview: 'Overview',
  balance: 'Total balance', balanceSummary: '3 accounts · Current balance',
  income: 'Income', spending: 'Spending', month: 'This month',
  budgets: 'Budgets', budgetHint: 'Budgets for the current period',
  noBudgets: 'No budgets for this period.', createBudget: 'Create budget',
  recent: 'Recent transactions', recentHint: '5 latest transactions',
  viewAll: 'View all', viewAllBudgets: 'View all budgets', viewAllTransactions: 'View all transactions',
  transactions: 'Transactions',
  coffeeRow: /^View details Đồ uống.*Tiền mặt · Cà phê sáng · 12\/04.*−45,000 VND$/,
  progress: 'Within limit · 37.5%', remaining: '1,000,000 VND remaining',
};

// Same integer amounts in both locales; only punctuation and VND display labels change.
const vnd = (locale, amount) => locale === 'vi'
  ? `${amount.toLocaleString('vi-VN')} ₫`
  : `${amount.toLocaleString('en-US')} VND`;

const tile = (overview, label) => overview.getByRole('button').filter({
  has: overview.page().getByText(label, { exact: true }),
});

async function checkOverview(page, copy, { hasBudget = false } = {}) {
  await expect(page.locator('html')).toHaveAttribute('lang', copy.lang);
  const overview = page.getByRole('main');
  await expect(overview).toHaveAttribute('lang', copy.lang);
  await expect(overview.getByRole('heading', exact(copy.overview))).toBeVisible();
  await expect(nav(page, copy.overview)).toHaveAttribute('aria-current', 'page');

  for (const [label, amount, caption] of [
    [copy.balance, 43500000, copy.balanceSummary],
    [copy.income, 20000000, copy.month],
    [copy.spending, 600000, copy.month],
  ]) {
    const summary = tile(overview, label);
    for (const text of [label, vnd(copy.lang, amount), caption]) {
      await expect(summary.getByText(text, { exact: true })).toBeVisible();
    }
  }

  for (const [heading, hint, action] of [
    [copy.budgets, copy.budgetHint, copy.viewAllBudgets],
    [copy.recent, copy.recentHint, copy.viewAllTransactions],
  ]) {
    await expect(overview.getByRole('heading', exact(heading))).toBeVisible();
    await expect(overview.getByText(hint, { exact: true })).toBeVisible();
    const viewAll = overview.getByRole('button', exact(action));
    await expect(viewAll).toBeVisible();
    await expect(viewAll).toHaveText(copy.viewAll);
  }
  await expect(overview.getByRole('button', exact(copy.viewAll))).toHaveCount(0);

  if (hasBudget) {
    const progress = overview.getByRole('progressbar', exact(budgetName));
    await expect(progress).toHaveAttribute('aria-valuenow', '37.5');
    await expect(progress).toHaveAttribute('aria-valuetext', copy.progress);
    for (const text of [budgetName, `${vnd(copy.lang, 600000)} / ${vnd(copy.lang, 1600000)}`, copy.remaining]) {
      await expect(overview.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(overview.getByRole('button', exact(copy.createBudget))).toHaveCount(0);
  } else {
    await expect(overview.getByText(copy.noBudgets, { exact: true })).toBeVisible();
    await expect(overview.getByRole('button', exact(copy.createBudget))).toBeVisible();
  }

  const recent = overview.getByRole('region', exact(copy.recent));
  await expect(recent).toHaveAttribute('tabindex', '0');
  // Synthetic category order, account label and note remain the same after switching locale.
  const rows = recent.getByRole('button');
  await expect(rows).toHaveCount(5);
  await expect(rows).toContainText(['Đồ uống', 'Bữa ăn', 'Thời trang', 'Di chuyển', 'Lương']);
  const coffee = recent.getByRole('button', { name: copy.coffeeRow });
  await expect(coffee).toBeVisible();
  await expect(coffee.getByText('Đồ uống', { exact: true })).toBeVisible();
  await expect(coffee.getByText(/Tiền mặt · Cà phê sáng/)).toBeVisible();
  await expect(coffee.getByText(`−${vnd(copy.lang, 45000)}`, { exact: true })).toBeVisible();
}

async function visitFromOverview(page, copy, action, path, heading) {
  await action.click();
  await expect(page).toHaveURL(url => url.pathname === path);
  await expect(page.getByRole('heading', exact(heading))).toBeVisible();
  await nav(page, copy.overview).click();
  await expect(page).toHaveURL(url => url.pathname === '/');
  await expect(page.getByRole('heading', exact(copy.overview))).toBeVisible();
}

test('DUC-30: Overview localizes without changing ledger values, data, or navigation', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  // December 4 in Vietnam while still December 3 in UTC; the next recurring entry is not due.
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/api/v1/ledger/commands') return;
    const body = request.postDataJSON();
    // Mock bootstrap and the periodic scheduler may issue their own recurring sync.
    if (body.type !== 'recurring.sync') writes.push(body);
  });

  await page.goto('/');
  await checkOverview(page, vi);
  const main = page.getByRole('main');
  const action = name => main.getByRole('button', exact(name));
  await visitFromOverview(page, vi, action(vi.viewAllBudgets), '/insights', vi.budgets);
  await visitFromOverview(page, vi, action(vi.viewAllTransactions), '/transactions', vi.transactions);

  // Stay in the same provider and mock ledger session when changing locale.
  await page.getByRole('button', exact('Cài đặt')).filter({ visible: true }).click();
  await expect(page).toHaveURL(url => url.pathname === '/settings');
  await page.getByRole('button', exact('English preview')).click();
  await nav(page, en.overview).click();
  await checkOverview(page, en);
  await visitFromOverview(page, en, tile(main, en.balance), '/accounts', 'Accounts');
  await visitFromOverview(page, en, tile(main, en.income), '/insights/reports', 'Reports');
  await visitFromOverview(page, en, tile(main, en.spending), '/insights/reports', 'Reports');
  await visitFromOverview(page, en, action(en.viewAllBudgets), '/insights', en.budgets);
  await visitFromOverview(page, en, action(en.viewAllTransactions), '/transactions', en.transactions);

  await main.getByRole('region', exact(en.recent)).getByRole('button', { name: en.coffeeRow }).click();
  const detail = page.getByRole('dialog', exact('Transaction details'));
  await expect(detail.getByText('Cà phê sáng', { exact: true })).toBeVisible();
  await detail.getByRole('button', exact('Close details')).click();
  await expect(detail).toHaveCount(0);
  await expect(page).toHaveURL(url => url.pathname === '/');
  expect(writes).toEqual([]);

  // The only intentional write seeds an active budget to verify the populated summary.
  await action(en.createBudget).click();
  await expect(page).toHaveURL(url => url.pathname === '/insights');
  await page.getByRole('button', exact('Add budget')).click();
  const budgetForm = page.getByRole('dialog', exact('Add budget'));
  await budgetForm.getByLabel('Budget name', { exact: true }).fill(budgetName);
  await budgetForm.getByLabel('Limit (VND)', { exact: true }).fill('1600000');
  await budgetForm.getByRole('button', exact('Save budget')).click();
  await expect(budgetForm).toHaveCount(0);
  await nav(page, en.overview).click();
  await checkOverview(page, en, { hasBudget: true });

  await page.getByRole('button', exact('Settings')).filter({ visible: true }).click();
  await page.getByRole('button', exact('Tiếng Việt')).click();
  await nav(page, vi.overview).click();
  await checkOverview(page, vi, { hasBudget: true });
  expect(writes).toEqual([expect.objectContaining({
    type: 'budget.action',
    change: expect.objectContaining({
      action: 'create',
      draft: expect.objectContaining({ name: budgetName, limit: 1600000 }),
    }),
  })]);
});
