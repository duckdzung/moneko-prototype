import { test, expect } from '@playwright/test';

const dialog = page => page.getByRole('dialog');
const cash = 'QA Cash';
const bank = 'QA Bank';
const vnd = n => n.toLocaleString('vi-VN') + ' ₫';

async function nav(page, name) {
  await page.locator('nav:visible').getByRole('button', { name, exact: true }).click();
}
async function closeAccount(page) {
  await dialog(page).getByRole('button', { name: 'Đóng chi tiết tài khoản' }).click();
}
async function openAccount(page, name) {
  await page.locator('.mk-account-row').filter({ has: page.getByText(name, { exact: true }) }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
}
async function addAccount(page, name, type = 'Tiền mặt', amount = 0) {
  await page.getByRole('button', { name: 'Thêm tài khoản', exact: true }).click();
  const form = dialog(page);
  await form.getByLabel('Tên tài khoản', { exact: true }).fill(name);
  await form.getByRole('group', { name: 'Loại tài khoản' }).getByRole('button', { name: type, exact: true }).click();
  await form.getByLabel('Số dư ban đầu', { exact: true }).fill(String(Math.abs(amount)));
  if (amount < 0) await form.getByLabel('Số dư âm').check();
  await form.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
}
async function balance(page, amount) {
  await expect(dialog(page).locator('.mk-account-hero strong')).toHaveText(vnd(amount));
}
async function menu(page, action) {
  await dialog(page).getByRole('button', { name: 'Tùy chọn tài khoản' }).click();
  await dialog(page).getByRole('menuitem', { name: action, exact: true }).click();
}
async function selectAccount(page, label, name) {
  await dialog(page).getByRole('combobox', { name: label, exact: true }).click();
  await dialog(page).getByRole('option', { name, exact: true }).click();
}
async function category(page, name) {
  await dialog(page).getByRole('button', { name: /^Danh mục / }).click();
  await dialog(page).getByRole('textbox', { name: 'Tìm danh mục' }).fill(name);
  await dialog(page).getByRole('button', { name, exact: true }).click();
}
async function addTransaction(page, name, kind, amount, cat) {
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).filter({ visible: true }).click();
  await dialog(page).getByRole('button', { name: kind, exact: true }).click();
  await dialog(page).getByLabel('Số tiền', { exact: true }).fill(String(amount));
  await selectAccount(page, 'Tài khoản', name);
  await category(page, cat);
  await dialog(page).getByRole('button', { name: 'Lưu giao dịch' }).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function transfer(page, target, amount, fee = 0) {
  await dialog(page).getByRole('button', { name: 'Chuyển tiền', exact: true }).click();
  await dialog(page).getByLabel('Số tiền', { exact: true }).fill(String(amount));
  await selectAccount(page, 'Tài khoản đích', target);
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill(String(fee));
  await dialog(page).getByRole('button', { name: 'Lưu giao dịch' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
}
async function openRow(page, name) {
  await dialog(page).locator('.mk-history-row').filter({ has: page.getByText(name, { exact: true }) }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết giao dịch');
}
async function deleteRow(page) {
  await dialog(page).getByRole('button', { name: 'Xóa giao dịch', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
}
async function adjust(page, actual) {
  await dialog(page).getByRole('button', { name: 'Điều chỉnh số dư', exact: true }).click();
  await dialog(page).getByLabel('Số dư thực tế').fill(String(Math.abs(actual)));
  if (actual < 0) await dialog(page).getByLabel('Số dư âm').check();
  else await dialog(page).getByLabel('Số dư âm').uncheck();
  await dialog(page).getByRole('button', { name: 'Xác nhận điều chỉnh' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
}
async function accountTotal(page, amount) {
  await expect(page.locator('.mk-accounts-total strong')).toHaveText(vnd(amount));
}
test.beforeEach(async ({ page }) => {
  // Match the committed mock seed month, independent of CI's calendar.
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.__qaErrors = errors;
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await nav(page, 'Tài khoản');
  await accountTotal(page, 43_500_000);
});
test.afterEach(async ({ page }) => {
  expect(page.__qaErrors ?? [], 'Uncaught browser errors').toEqual([]);
});
test('AC-01/02/05/06: create, rename, duplicate labels, opening balance, delete', async ({ page }) => {
  await addAccount(page, cash, 'Tiền mặt', 1_000_000);
  await balance(page, 1_000_000);
  await menu(page, 'Chỉnh sửa tài khoản');
  await dialog(page).getByLabel('Tên tài khoản', { exact: true }).fill('QA Cash Updated');
  await dialog(page).getByLabel('Số dư ban đầu').fill('1200000');
  await dialog(page).getByRole('group', { name: 'Loại tài khoản' }).getByRole('button', { name: 'Ví điện tử' }).click();
  await dialog(page).getByRole('group', { name: 'Biểu tượng' }).getByRole('button', { name: 'Ví tiền' }).click();
  await dialog(page).getByRole('group', { name: 'Màu sắc' }).getByRole('button', { name: 'Xanh dương' }).click();
  await dialog(page).getByLabel('Ghi chú (không bắt buộc)').fill('QA note');
  await dialog(page).getByRole('button', { name: 'Lưu thay đổi' }).click();
  await balance(page, 1_200_000);
  await expect(dialog(page).getByText('QA note', { exact: true })).toBeVisible();
  await closeAccount(page);
  await addAccount(page, bank, 'Tài khoản ngân hàng');
  await closeAccount(page);
  await addAccount(page, 'QA Cash Updated', 'Ví điện tử');
  await closeAccount(page);
  await expect(page.locator('.mk-account-row').filter({ hasText: /QA Cash Updated · #/ })).toHaveCount(2);
  await accountTotal(page, 44_700_000);
  await addAccount(page, 'QA Temp', 'Tiền mặt', 50_000);
  await menu(page, 'Xóa tài khoản');
  await expect(dialog(page).getByText(vnd(44_700_000), { exact: true })).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Hủy' }).click();
  await balance(page, 50_000);
  await menu(page, 'Xóa tài khoản');
  await dialog(page).getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect(page.locator('.mk-account-row').filter({ hasText: 'QA Temp' })).toHaveCount(0);
  await accountTotal(page, 44_700_000);
});
test('AC-03/04/05: expense edit/delete, negative balance and opening lock', async ({ page }) => {
  await addAccount(page, cash, 'Tiền mặt', 1_000_000);
  await closeAccount(page);
  await addTransaction(page, cash, 'Chi tiêu', 1_200_000, 'Bữa ăn');
  await openAccount(page, cash);
  await balance(page, -200_000);
  await menu(page, 'Chỉnh sửa tài khoản');
  await expect(dialog(page).getByLabel('Số dư ban đầu')).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  await openRow(page, 'Bữa ăn');
  await dialog(page).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await dialog(page).getByLabel('Số tiền', { exact: true }).fill('150000');
  await dialog(page).getByRole('button', { name: 'Lưu giao dịch' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
  await balance(page, 850_000);
  await openRow(page, 'Bữa ăn');
  await deleteRow(page);
  await balance(page, 1_000_000);
  await closeAccount(page);
  await addTransaction(page, cash, 'Thu nhập', 200_000, 'Lương');
  await openAccount(page, cash);
  await balance(page, 1_200_000);
  await openRow(page, 'Lương');
  await deleteRow(page);
  await balance(page, 1_000_000);
});
test('AC-11/12: transfer fee, edit, delete and receiving account lock', async ({ page }) => {
  await addAccount(page, bank, 'Tài khoản ngân hàng');
  await closeAccount(page);
  await addAccount(page, cash, 'Tiền mặt', 1_000_000);
  await transfer(page, bank, 100_000, 1_000);
  await balance(page, 899_000);
  await closeAccount(page);
  await accountTotal(page, 44_499_000);
  await openAccount(page, bank);
  await balance(page, 100_000);
  await menu(page, 'Chỉnh sửa tài khoản');
  await expect(dialog(page).getByLabel('Số dư ban đầu')).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  await openRow(page, 'Chuyển khoản');
  await dialog(page).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await dialog(page).getByLabel('Số tiền', { exact: true }).fill('200000');
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('2000');
  await dialog(page).getByRole('button', { name: 'Lưu giao dịch' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
  await balance(page, 200_000);
  await closeAccount(page);
  await accountTotal(page, 44_498_000);
  await openAccount(page, cash);
  await balance(page, 798_000);
  await openRow(page, 'Chuyển khoản');
  await deleteRow(page);
  await balance(page, 1_000_000);
  await closeAccount(page);
  await openAccount(page, bank);
  await balance(page, 0);
  await closeAccount(page);
  await accountTotal(page, 44_500_000);
});
test('AC-10: adjustment zero guard, edit and delete', async ({ page }) => {
  await addAccount(page, cash, 'Tiền mặt', 1_000_000);
  await dialog(page).getByRole('button', { name: 'Điều chỉnh số dư', exact: true }).click();
  await expect(dialog(page).getByRole('button', { name: 'Xác nhận điều chỉnh' })).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  await adjust(page, 800_000);
  await balance(page, 800_000);
  await openRow(page, 'Điều chỉnh số dư');
  await dialog(page).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await dialog(page).getByLabel('Khoản điều chỉnh', { exact: true }).fill('100000');
  await dialog(page).getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
  await balance(page, 900_000);
  await openRow(page, 'Điều chỉnh số dư');
  await deleteRow(page);
  await balance(page, 1_000_000);
  await closeAccount(page);
  await nav(page, 'Tổng quan');
  await expect(page.locator('.mk-metric strong').nth(0)).toHaveText(vnd(20_000_000));
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText(vnd(600_000));
});
test('AC-07/08/09: archive guard, linked transfer read-only, restore', async ({ page }) => {
  await addAccount(page, bank, 'Tài khoản ngân hàng');
  await closeAccount(page);
  await addAccount(page, cash, 'Tiền mặt', 1_000_000);
  await menu(page, 'Lưu trữ tài khoản');
  await expect(dialog(page).getByRole('alert')).toContainText('số dư bằng 0');
  await dialog(page).getByRole('button', { name: 'Đã hiểu' }).click();
  await transfer(page, bank, 100_000);
  await closeAccount(page);
  await openAccount(page, bank);
  await adjust(page, 0);
  await balance(page, 0);
  await menu(page, 'Xóa tài khoản');
  await expect(dialog(page).getByRole('alert')).toContainText('đã có giao dịch');
  await dialog(page).getByRole('button', { name: 'Đã hiểu' }).click();
  await menu(page, 'Lưu trữ tài khoản');
  await dialog(page).getByRole('button', { name: 'Lưu trữ', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.mk-account-row').filter({ hasText: bank })).toHaveCount(0);
  await openAccount(page, cash);
  await openRow(page, 'Chuyển khoản');
  await expect(dialog(page).getByText(/Giao dịch chỉ đọc/)).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: 'Chỉnh sửa', exact: true })).toHaveCount(0);
  await dialog(page).getByRole('button', { name: 'Đóng chi tiết' }).click();
  await closeAccount(page);
  await page.getByRole('button', { name: /Tài khoản đã lưu trữ/ }).click();
  await openAccount(page, bank + ' · Đã lưu trữ');
  await dialog(page).getByRole('button', { name: 'Khôi phục tài khoản', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
  await balance(page, 0);
  await openRow(page, 'Chuyển khoản');
  await expect(dialog(page).getByRole('button', { name: 'Chỉnh sửa', exact: true })).toBeVisible();
});
test('DUC-12: overflow dismiss and responsive layout', async ({ page }) => {
  await openAccount(page, 'Tiền mặt');
  const trigger = dialog(page).getByRole('button', { name: 'Tùy chọn tài khoản' });
  const history = dialog(page).locator('.mk-account-history');
  const before = await history.boundingBox();
  await trigger.click();
  await expect(dialog(page).getByRole('menu')).toBeVisible();
  expect((await history.boundingBox()).y).toBe(before.y);
  await page.keyboard.press('Escape');
  await expect(dialog(page).getByRole('menu')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await closeAccount(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


async function recurring(page) {
  await nav(page, 'Giao dịch');
  await page.getByRole('button', { name: 'Định kỳ', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Giao dịch định kỳ', exact: true })).toBeVisible();
}
async function archive(page) {
  await menu(page, 'Lưu trữ tài khoản');
  await dialog(page).getByRole('button', { name: 'Lưu trữ', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function archivedAccount(page, name) {
  const trigger = page.getByRole('button', { name: /Tài khoản đã lưu trữ/ });
  if (await trigger.getAttribute('aria-expanded') === 'false') await trigger.click();
  await openAccount(page, name + ' · Đã lưu trữ');
}
test('AC-06/07/08/09: recurring references block delete/archive and resume until restore', async ({ page }) => {
  await addAccount(page, cash, 'Tiền mặt');
  await closeAccount(page);
  await addAccount(page, bank, 'Tài khoản ngân hàng');
  await closeAccount(page);
  await recurring(page);
  await page.locator('.mk-recurring-top').getByRole('button', { name: 'Thêm', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Chuyển khoản', exact: true }).click();
  await dialog(page).getByLabel('Số tiền', { exact: true }).fill('10000');
  await selectAccount(page, 'Tài khoản nguồn', cash);
  await selectAccount(page, 'Tài khoản đích', bank);
  await dialog(page).getByLabel('Ngày bắt đầu', { exact: true }).fill('2026-12-05');
  await dialog(page).getByRole('button', { name: 'Lưu quy tắc' }).click();
  await expect(dialog(page)).toHaveCount(0);
  const qaRule = page.locator('.mk-rule-card').filter({ hasText: /QA Cash.*QA Bank/ });
  await expect(qaRule).toHaveCount(1);
  await nav(page, 'Tài khoản');
  for (const name of [cash, bank]) {
    await openAccount(page, name);
    await balance(page, 0);
    await menu(page, 'Lưu trữ tài khoản');
    await expect(dialog(page).getByRole('alert')).toContainText('định kỳ hoạt động');
    await dialog(page).getByRole('button', { name: 'Đã hiểu' }).click();
    await closeAccount(page);
  }
  await recurring(page);
  await qaRule.click();
  await dialog(page).getByRole('button', { name: 'Tạm dừng', exact: true }).click();
  await expect(dialog(page).locator('.mk-rule-status')).toHaveText('Tạm dừng');
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  await nav(page, 'Tài khoản');
  await openAccount(page, bank);
  await menu(page, 'Xóa tài khoản');
  await expect(dialog(page).getByRole('alert')).toContainText('quy tắc định kỳ');
  await dialog(page).getByRole('button', { name: 'Đã hiểu' }).click();
  await archive(page);
  await recurring(page);
  await qaRule.click();
  await expect(dialog(page).getByRole('button', { name: 'Tiếp tục', exact: true })).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  await nav(page, 'Tài khoản');
  await archivedAccount(page, bank);
  await dialog(page).getByRole('button', { name: 'Khôi phục tài khoản', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await closeAccount(page);
  await recurring(page);
  await qaRule.click();
  await expect(dialog(page).locator('.mk-rule-status')).toHaveText('Tạm dừng');
  await expect(dialog(page).getByRole('button', { name: 'Tiếp tục', exact: true })).toBeEnabled();
  await dialog(page).getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await expect(dialog(page).locator('.mk-rule-status')).toHaveText('Đang hoạt động');
});

test('AC-08/10/11: archived history filter retains rows, transfer fee belongs to source only', async ({ page }) => {
  await addAccount(page, bank, 'Tài khoản ngân hàng');
  await closeAccount(page);
  await addAccount(page, cash, 'Tiền mặt', 1_000_000);
  await transfer(page, bank, 100_000, 1_000);
  await closeAccount(page);
  await openAccount(page, bank);
  await adjust(page, 0);
  await archive(page);
  await nav(page, 'Giao dịch');
  const filter = async (name) => {
    await page.getByRole('button', { name: /^Bộ lọc/ }).click();
    await dialog(page).getByRole('button', { name: 'Đặt lại', exact: true }).click();
    await dialog(page).getByRole('button', { name, exact: true }).click();
    await dialog(page).getByRole('button', { name: 'Áp dụng', exact: true }).click();
  };
  await filter(bank + ' · Đã lưu trữ');
  await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(2);
  await expect(page.locator('.mk-history-totals strong').nth(0)).toHaveText(vnd(0));
  await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText(vnd(0));
  await page.locator('.mk-history-scroll .mk-history-row').filter({ has: page.getByText('Điều chỉnh số dư', { exact: true }) }).click();
  await expect(dialog(page).getByText(/Giao dịch chỉ đọc/)).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: 'Xóa giao dịch', exact: true })).toHaveCount(0);
  await dialog(page).getByRole('button', { name: 'Đóng chi tiết' }).click();
  await filter(cash);
  await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(1);
  await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText(vnd(1000));
  await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click();
  await expect(page.locator('.mk-history-totals strong').nth(0)).toHaveText(vnd(20_000_000));
  await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText(vnd(601_000));
  await nav(page, 'Tổng quan');
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText(vnd(601_000));
});

test('DUC-12: one or zero active accounts, safe empty states and restore', async ({ page }) => {
  await recurring(page);
  const active = page.locator('.mk-rule-card').filter({ has: page.locator('.mk-rule-status.active') });
  await expect(active.first()).toBeVisible(); // Verify the seeded rules before pausing them.
  while (await active.count()) {
    await active.first().click();
    await dialog(page).getByRole('button', { name: 'Tạm dừng', exact: true }).click();
    await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  }
  await nav(page, 'Tài khoản');
  for (const name of ['Ngân hàng', 'Ví điện tử']) {
    await openAccount(page, name);
    await adjust(page, 0);
    await archive(page);
  }
  await openAccount(page, 'Tiền mặt');
  await expect(dialog(page).getByRole('button', { name: 'Chuyển tiền', exact: true })).toBeDisabled();
  await expect(dialog(page).getByText(/ít nhất 2 tài khoản/)).toBeVisible();
  await closeAccount(page);
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).filter({ visible: true }).click();
  await expect(dialog(page).getByRole('button', { name: 'Chuyển khoản', exact: true })).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
  await openAccount(page, 'Tiền mặt');
  await adjust(page, 0);
  await archive(page);
  await expect(page.getByRole('heading', { name: 'Chưa có tài khoản hoạt động' })).toBeVisible();
  await accountTotal(page, 0);
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).filter({ visible: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByText('Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.')).toBeVisible();
  await recurring(page);
  await expect(page.locator('.mk-recurring-top').getByRole('button', { name: 'Thêm', exact: true })).toBeDisabled();
  await nav(page, 'Tài khoản');
  await archivedAccount(page, 'Tiền mặt');
  await dialog(page).getByRole('button', { name: 'Khôi phục tài khoản', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await balance(page, 0);
  await expect(dialog(page).getByRole('button', { name: 'Chuyển tiền', exact: true })).toBeDisabled();
});

test('DUC-12: narrow mobile and tablet, overflow backdrop, dirty form cancellation', async ({ page }) => {
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await openAccount(page, 'Tiền mặt');
    const trigger = dialog(page).getByRole('button', { name: 'Tùy chọn tài khoản' });
    await trigger.click();
    await expect(dialog(page).getByRole('menuitem', { name: 'Chỉnh sửa tài khoản' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(dialog(page).getByRole('menuitem', { name: 'Lưu trữ tài khoản' })).toBeFocused();
    const panel = await dialog(page).boundingBox();
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(width + 1);
    await page.mouse.click(2, 2);
    await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
    await expect(dialog(page).getByRole('menu')).toHaveCount(0);
    await menu(page, 'Chỉnh sửa tài khoản');
    await dialog(page).getByLabel('Tên tài khoản', { exact: true }).fill('QA Unsaved');
    page.once('dialog', d => d.dismiss());
    await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(dialog(page)).toHaveAccessibleName('Chỉnh sửa tài khoản');
    page.once('dialog', d => d.accept());
    await dialog(page).getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(dialog(page)).toHaveAccessibleName('Chi tiết tài khoản');
    await expect(dialog(page).getByRole('heading', { name: 'Tiền mặt', exact: true })).toBeVisible();
    await closeAccount(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
