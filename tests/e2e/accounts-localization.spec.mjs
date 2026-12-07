import { test, expect } from '@playwright/test';

const exact = name => ({ name, exact: true });
const nav = (page, name) => page.locator('nav:visible').getByRole('button', exact(name));
const dialog = (page, name = 'Account details') => page.getByRole('dialog', exact(name));
const closeAccount = page => dialog(page).getByRole('button', exact('Close account details')).click();

async function chooseAction(page, name) {
  const detail = dialog(page);
  await detail.getByRole('button', exact('Account options')).click();
  const menu = detail.getByRole('menu', exact('Account options'));
  await menu.getByRole('menuitem', exact(name)).click();
  return dialog(page, name);
}

async function openEnglishAccounts(page) {
  await page.getByRole('button', exact('Cài đặt')).filter({ visible: true }).click();
  await page.getByRole('button', exact('English')).click();
  await nav(page, 'Accounts').click();
  await expect(page).toHaveURL(url => url.pathname === '/accounts');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  return page.getByRole('main');
}

function accountWrites(page) {
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/api/v1/ledger/commands') return;
    const command = request.postDataJSON();
    if (command.type.startsWith('account.') || command.type === 'adjustment.save') writes.push(command);
  });
  return writes;
}

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  // The Vietnam business date is December 4, even though UTC is still December 3.
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  await page.goto('/');
  await expect(page.getByRole('heading', exact('Tổng quan'))).toBeVisible();
});

test('DUC-34: accounts localize create, edit and delete without changing names, notes or integer VND', async ({ page }) => {
  const writes = accountWrites(page);
  await nav(page, 'Tài khoản').click();
  const viMain = page.getByRole('main');
  const viTotal = viMain.getByRole('region', exact('Tổng số dư tài khoản'));
  await expect(viTotal).toContainText('43.500.000 ₫');
  const viCash = viMain.getByRole('button', { name: /^Xem tài khoản Tiền mặt.*1\.500\.000 ₫$/ });
  await viCash.press('Enter');
  const viDetail = dialog(page, 'Chi tiết tài khoản');
  await expect(viDetail.getByRole('heading', exact('04/12/2026'))).toBeVisible();
  await expect(viDetail.getByRole('button', exact('Đóng chi tiết tài khoản'))).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(viCash).toBeFocused();

  const main = await openEnglishAccounts(page);
  await expect(nav(page, 'Accounts')).toHaveAttribute('aria-current', 'page');
  await expect(main).toHaveAttribute('lang', 'en');
  const total = main.getByRole('region', exact('Total account balance'));
  await expect(total).toContainText('43,500,000 VND');
  await expect(total).toContainText('3 accounts · Current balance');
  await expect(main.getByRole('region', exact('Digital wallets'))).toContainText('1 account');
  await main.getByRole('button', exact('Add account')).click();
  const form = dialog(page, 'Add account');
  const close = form.getByRole('button', exact('Close'));
  const name = form.getByRole('textbox', exact('Account name'));
  const opening = form.getByLabel('Opening balance', { exact: true });
  const create = form.getByRole('button', exact('Create account'));
  await expect(form).toHaveAttribute('lang', 'en');
  await expect(close).toBeFocused();
  await create.click();
  await expect(form.getByRole('alert')).toHaveText('Enter an account name and a valid balance in VND.');
  await expect(name).toBeFocused();
  expect(writes).toEqual([]);

  await name.fill('Quỹ dự phòng');
  await form.getByRole('group', exact('Account type')).getByRole('button', exact('Digital wallet')).click();
  await form.getByRole('group', exact('Icon')).getByRole('button', exact('Gift')).click();
  await form.getByRole('group', exact('Color')).getByRole('button', exact('Pink')).click();
  await form.getByRole('textbox', exact('Note (optional)')).fill('Không đổi ghi chú $&');
  // This is a safe input by itself, but adding it to the ledger would overflow.
  await opening.fill(String(Number.MAX_SAFE_INTEGER));
  await create.click();
  await expect(form.getByRole('alert')).toHaveText('The total exceeds the safe whole-number limit for VND. Enter a smaller amount.');
  await opening.fill('12000');
  await expect(opening).toHaveValue('12,000');
  const prompt = page.waitForEvent('dialog');
  const dismiss = close.click();
  const confirmDiscard = await prompt;
  expect(confirmDiscard.message()).toBe('Discard unsaved changes?');
  await confirmDiscard.dismiss();
  await dismiss;
  await expect(name).toHaveValue('Quỹ dự phòng');
  await expect(opening).toHaveValue('12,000');
  await create.click();

  const detail = dialog(page);
  await expect(detail.getByRole('status')).toHaveText('Sample account created');
  await expect(detail.getByRole('heading', exact('Quỹ dự phòng'))).toBeVisible();
  await expect(detail.getByRole('heading', exact('No transactions yet'))).toBeVisible();
  await expect(detail.getByText('Không đổi ghi chú $&', { exact: true })).toBeVisible();
  await expect(detail.locator('.mk-account-hero strong')).toHaveText('12,000 VND');
  const edit = await chooseAction(page, 'Edit account');
  const editOpening = edit.getByLabel('Opening balance', { exact: true });
  await expect(editOpening).toHaveValue('12,000');
  await editOpening.fill('13000');
  await edit.getByRole('checkbox', exact('Negative balance')).check();
  await edit.getByRole('button', exact('Save changes')).click();
  await expect(detail.getByRole('status')).toHaveText('Sample account updated');
  await expect(detail.locator('.mk-account-hero strong')).toHaveText('-13,000 VND');

  const archiveBlocked = await chooseAction(page, 'Archive account');
  await expect(archiveBlocked.getByRole('alert')).toContainText('Only accounts with a zero balance can be archived.');
  await expect(archiveBlocked.getByRole('button', exact('Archive'))).toHaveCount(0);
  await archiveBlocked.getByRole('button', exact('Got it')).click();
  const remove = await chooseAction(page, 'Delete account');
  await expect(remove.getByText('43,500,000 VND', { exact: true })).toBeVisible();
  await expect(remove.getByRole('button', exact('Cancel'))).toBeFocused();
  await remove.getByRole('button', exact('Cancel')).click();
  expect(writes).toHaveLength(3);
  await chooseAction(page, 'Delete account');
  await remove.getByRole('button', exact('Delete')).click();
  await expect(page.getByRole('status')).toHaveText('Sample account deleted');
  await expect(total).toContainText('43,500,000 VND');
  await expect(main.getByRole('button', { name: /Quỹ dự phòng/ })).toHaveCount(0);

  const draft = { label: 'Quỹ dự phòng', type: 'ewallet', icon: 'Gift', tone: 'pink', note: 'Không đổi ghi chú $&' };
  expect(writes).toEqual([
    { type: 'account.save', draft: { ...draft, openingBalance: Number.MAX_SAFE_INTEGER } },
    { type: 'account.save', draft: { ...draft, openingBalance: 12000 } },
    { type: 'account.save', id: 'account-4', draft: { ...draft, openingBalance: -13000 } },
    { type: 'account.action', id: 'account-4', action: 'delete' },
  ]);
});

test('DUC-34: adjustment, archive and restore preserve history and business date in English', async ({ page }) => {
  const writes = accountWrites(page);
  const main = await openEnglishAccounts(page);
  const cash = main.getByRole('button', { name: /^View account Tiền mặt.*1,500,000 VND$/ });
  await cash.click();
  const detail = dialog(page);
  await expect(detail.getByRole('heading', exact('12/04/2026'))).toBeVisible();
  await expect(detail.getByRole('button', { name: /Cà phê sáng.*−45,000 VND$/ })).toBeVisible();

  const locked = await chooseAction(page, 'Edit account');
  await expect(locked.getByLabel('Opening balance', { exact: true })).toBeDisabled();
  await expect(locked.getByText('This account already has transactions. Use Adjust balance to correct its balance.')).toBeVisible();
  await locked.getByRole('button', exact('Close')).click();

  await detail.getByRole('button', exact('Adjust balance')).click();
  const adjustment = dialog(page, 'Adjust balance');
  const amount = adjustment.getByLabel('Actual balance', { exact: true });
  const save = adjustment.getByRole('button', exact('Confirm adjustment'));
  await expect(amount).toHaveValue('1,500,000');
  await expect(save).toBeDisabled();
  await amount.fill('9007199254740992');
  await expect(adjustment.getByText('The amount exceeds the safe whole-number limit.')).toBeVisible();
  await expect(save).toBeDisabled();
  await amount.fill('100000');
  await adjustment.getByRole('textbox', exact('Reason (optional)')).fill('Đối chiếu cuối ngày');
  await expect(adjustment.getByText('−1,400,000 VND', { exact: true })).toBeVisible();
  await save.click();
  await expect(detail.getByRole('status')).toHaveText('Balance adjusted');
  const row = detail.getByRole('button', { name: /Balance adjustment.*Đối chiếu cuối ngày.*−1,400,000 VND Adjustment$/ });
  await row.click();

  await dialog(page, 'Transaction details').getByRole('button', exact('Edit')).click();
  const editAdjustment = dialog(page, 'Edit adjustment');
  await expect(editAdjustment.getByLabel('Adjustment amount', { exact: true })).toHaveValue('1,400,000');
  await expect(editAdjustment.getByRole('checkbox', exact('Negative adjustment'))).toBeChecked();
  await editAdjustment.getByLabel('Adjustment amount', { exact: true }).fill('1500000');
  await editAdjustment.getByRole('button', exact('Save changes')).click();
  await expect(detail.getByRole('status')).toHaveText('Balance adjustment updated');
  await expect(detail.locator('.mk-account-hero strong')).toHaveText('0 VND');

  const deleteBlocked = await chooseAction(page, 'Delete account');
  await expect(deleteBlocked.getByRole('alert')).toContainText('This account has transactions and cannot be deleted.');
  await expect(deleteBlocked.getByRole('button', exact('Delete'))).toHaveCount(0);
  await deleteBlocked.getByRole('button', exact('Got it')).click();
  const archive = await chooseAction(page, 'Archive account');
  await archive.getByRole('button', exact('Archive')).click();
  await expect(page.getByRole('status')).toHaveText('Account archived');
  const archived = main.getByRole('button', exact('Archived accounts (1)'));
  await expect(archived).toHaveAttribute('aria-expanded', 'false');
  await archived.click();
  await expect(archived).toHaveAttribute('aria-expanded', 'true');
  await main.getByRole('button', { name: /Tiền mặt · Archived.*0 VND$/ }).click();
  await expect(detail.getByRole('heading', exact('Tiền mặt · Archived'))).toBeVisible();
  await expect(detail.getByRole('heading', exact('12/04/2026'))).toBeVisible();
  await expect(detail.getByRole('button', exact('Adjust balance'))).toHaveCount(0);
  await detail.getByRole('button', exact('Restore account')).click();
  await dialog(page, 'Restore account').getByRole('button', exact('Restore')).click();
  await expect(detail.getByRole('status')).toHaveText('Account restored');
  await expect(detail.getByRole('heading', exact('Tiền mặt'))).toBeVisible();
  await expect(detail.getByRole('button', { name: /Balance adjustment.*−1,500,000 VND Adjustment$/ })).toBeVisible();
  await closeAccount(page);
  await expect(archived).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const originalId = writes[0]?.id;
  expect(originalId).toMatch(/^tx-/);
  expect(writes).toEqual([
    { type: 'adjustment.save', id: originalId, account: 'cash-1', delta: -1400000, note: 'Đối chiếu cuối ngày' },
    { type: 'adjustment.save', id: originalId, originalId, account: 'cash-1', delta: -1500000, note: 'Đối chiếu cuối ngày' },
    { type: 'account.action', id: 'cash-1', action: 'archive' },
    { type: 'account.action', id: 'cash-1', action: 'restore' },
  ]);
});
