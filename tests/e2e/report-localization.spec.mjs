import { test, expect } from '@playwright/test';

const exact = name => ({ name, exact: true });
const nav = (page, name) => page.locator('nav:visible').getByRole('button', exact(name));

async function openReports(page, { locale, insights, reports, reportName }) {
  await nav(page, insights).click();
  const tabs = page.getByRole('group', exact(insights));
  await expect(tabs).toHaveAttribute('lang', locale);
  const reportsTab = tabs.getByRole('button', exact(reports));
  await reportsTab.click();
  await expect(page).toHaveURL(/\/insights\/reports$/);
  await expect(reportsTab).toHaveAttribute('aria-current', 'page');

  const report = page.getByRole('region', exact(reportName));
  await expect(report).toHaveAttribute('lang', locale);
  await expect(report.getByRole('heading', exact(reports))).toBeVisible();
  return report;
}

async function checkDateRange(report, { locale, filters, period, start, end, error, summary }) {
  const filter = report.getByRole('region', exact(filters));
  const periodSelect = filter.getByRole('combobox', exact(period));
  await expect(periodSelect).toHaveValue('month');
  await periodSelect.selectOption('custom');
  const startDate = filter.getByLabel(start, { exact: true });
  const endDate = filter.getByLabel(end, { exact: true });
  await expect(startDate).toHaveValue('2026-12-01');
  await expect(endDate).toHaveValue('2026-12-31');

  const cashFlow = report.getByRole('region', exact(summary));
  await endDate.fill('2026-12-04');
  await startDate.fill('2026-12-05');
  const alert = filter.getByRole('alert');
  await expect(alert).toHaveText(error);
  await expect(alert).toHaveAttribute('lang', locale);
  await expect(cashFlow).toHaveCount(0);

  await startDate.fill('2026-12-04');
  await expect(alert).toHaveCount(0);
  await expect(cashFlow).toBeVisible();
}

test('DUC-28: Reports localize business dates, validation and drill-down through the Settings preview', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  // Dec 4 in Vietnam, still Dec 3 in UTC.
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', exact('Tổng quan'))).toBeVisible();

  await page.getByRole('button', exact('Cài đặt')).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByRole('button', exact('English preview')).click();
  await expect(html).toHaveAttribute('lang', 'en');

  const english = await openReports(page, {
    locale: 'en', insights: 'Insights', reports: 'Reports', reportName: 'Financial reports',
  });
  const balance = english.getByRole('region', exact('Balance trends'));
  await expect(balance.getByText('Balance on 12/04/2026', { exact: true })).toBeVisible();
  await expect(balance.getByRole('region', exact('Balance chart'))).toBeVisible();
  await checkDateRange(english, {
    locale: 'en', filters: 'Report filters', period: 'Period', start: 'Start date', end: 'End date',
    error: 'Enter a valid start and end date. The end date cannot be before the start date.',
    summary: 'Income and spending for the period',
  });

  const chart = english.getByRole('region', exact('Cash flow chart'));
  const point = chart.getByRole('button');
  await expect(point).toHaveAccessibleName(/12\/04\/2026.*Income 0 VND.*Spending 130,000 VND/);
  await point.click();
  const dialog = page.getByRole('dialog', exact('Report transactions'));
  await expect(dialog).toHaveAttribute('lang', 'en');
  await expect(dialog.getByRole('heading', exact('Cash flow · 12/04/2026'))).toBeVisible();
  // App-owned action and formatting change; the category, account and note do not.
  await expect(dialog.getByRole('button', { name: /^View details Đồ uống.*Tiền mặt.*Cà phê sáng.*12\/04.*−45,000 VND$/ })).toBeVisible();
  const close = dialog.getByRole('button', exact('Close'));
  await expect(close).toBeFocused();
  await close.click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', exact('Settings')).filter({ visible: true }).click();
  await page.getByRole('button', exact('Tiếng Việt')).click();
  await expect(html).toHaveAttribute('lang', 'vi');
  const vietnamese = await openReports(page, {
    locale: 'vi', insights: 'Phân tích', reports: 'Báo cáo', reportName: 'Báo cáo tài chính',
  });
  await expect(vietnamese.getByText('Số dư theo ngày 04/12/2026', { exact: true })).toBeVisible();
  await checkDateRange(vietnamese, {
    locale: 'vi', filters: 'Bộ lọc báo cáo', period: 'Thời gian', start: 'Từ ngày', end: 'Đến ngày',
    error: 'Nhập ngày bắt đầu và ngày kết thúc hợp lệ. Ngày kết thúc không được trước ngày bắt đầu.',
    summary: 'Thu chi trong kỳ',
  });
});
