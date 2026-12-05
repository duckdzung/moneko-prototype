import {test,expect} from '@playwright/test';
const nav=(page,name)=>page.locator('nav:visible').getByRole('button',{name,exact:true}).click();
const modal=page=>page.getByRole('dialog');
const card=page=>page.locator('[data-budget-id]').filter({has:page.getByText('QA Ăn uống',{exact:true})});
async function openBudgets(page){
  await nav(page,'Phân tích');await expect(page.getByRole('heading',{name:'Ngân sách',exact:true})).toBeVisible();
}
async function add(page,limit='150000'){
  await page.getByRole('button',{name:'Thêm ngân sách',exact:true}).click();
  await expect(modal(page)).toHaveAccessibleName('Thêm ngân sách');
  await modal(page).getByLabel('Tên ngân sách',{exact:true}).fill('QA Ăn uống');
  await modal(page).getByLabel('Hạn mức (VND)',{exact:true}).fill(limit);
  await modal(page).getByRole('radio',{name:'Chọn tài khoản',exact:true}).check();
  await modal(page).getByRole('checkbox',{name:'Tiền mặt',exact:true}).check();
  await modal(page).getByRole('radio',{name:'Chọn danh mục',exact:true}).check();
  await modal(page).getByRole('checkbox',{name:'Ăn uống',exact:true}).check();
  await modal(page).getByRole('button',{name:'Lưu ngân sách',exact:true}).click();
  await expect(modal(page)).toHaveCount(0);
}
test.beforeEach(async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.__budgetErrors=errors;
  await page.goto('/');await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
});
test.afterEach(async({page})=>expect(page.__budgetErrors??[]).toEqual([]));
test('DUC-9: live budget scope, usage, overspend and Overview share a confirmed ledger',async({page})=>{
  await expect(page.getByText('Chưa có ngân sách trong kỳ.',{exact:true})).toBeVisible();
  await openBudgets(page);await add(page);
  await expect(card(page)).toContainText('130.000 ₫ / 150.000 ₫');
  await expect(card(page)).toContainText('Sắp đạt hạn mức');
  await nav(page,'Tổng quan');await expect(page.getByRole('progressbar',{name:'QA Ăn uống'})).toBeVisible();
  await page.getByRole('button',{name:'Thêm giao dịch',exact:true}).filter({visible:true}).first().click();
  const tx=modal(page);
  await tx.getByRole('combobox',{name:'Tài khoản',exact:true}).click();await tx.getByRole('option',{name:'Tiền mặt',exact:true}).click();
  await tx.getByLabel('Số tiền',{exact:true}).fill('30000');
  await tx.getByRole('button',{name:/^Danh mục /}).click();await tx.getByRole('textbox',{name:'Tìm danh mục'}).fill('Bữa ăn');await tx.getByRole('button',{name:'Bữa ăn',exact:true}).click();
  await tx.getByLabel('Ghi chú (không bắt buộc)',{exact:true}).fill('QA budget overspend');
  await tx.getByRole('button',{name:'Lưu giao dịch',exact:true}).click();await expect(tx).toHaveCount(0);
  await expect(page.getByRole('progressbar',{name:'QA Ăn uống'})).toHaveAttribute('aria-valuetext',/Vượt hạn mức/);
  await openBudgets(page);await expect(card(page)).toContainText('160.000 ₫ / 150.000 ₫');await expect(card(page)).toContainText('Vượt 10.000 ₫');
  await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await expect(modal(page).getByRole('heading',{name:'Giao dịch liên quan'})).toBeVisible();
  await expect(modal(page).getByRole('button',{name:/Bữa ăn.*30\.000 ₫/})).toBeVisible();
  await modal(page).getByRole('button',{name:'Chỉnh sửa ngân sách'}).click();
  await modal(page).getByLabel('Hạn mức (VND)',{exact:true}).fill('200000');
  await modal(page).getByRole('button',{name:'Lưu ngân sách'}).click();
  await expect(modal(page)).toHaveAccessibleName('Chi tiết ngân sách: QA Ăn uống');
  await expect(modal(page)).toContainText('160.000 ₫ / 200.000 ₫');
  page.once('dialog',d=>d.accept());await modal(page).getByRole('button',{name:'Dừng lặp lại',exact:true}).click();
  await expect(modal(page).getByText('Đã dừng lặp lại',{exact:true})).toBeVisible();
  await modal(page).getByRole('button',{name:'Đóng',exact:true}).click();await expect(card(page)).toContainText('Đã dừng lặp');
  await page.reload();await expect(page.getByRole('heading',{name:'Ngân sách',exact:true})).toBeVisible();await expect(card(page)).toHaveCount(0);
});
test('DUC-9: explicit selection validation, custom period and unsaved form guard',async({page})=>{
  await openBudgets(page);await page.getByRole('button',{name:'Thêm ngân sách',exact:true}).click();
  const f=modal(page);await f.getByLabel('Tên ngân sách',{exact:true}).fill('QA Ăn uống');await f.getByLabel('Hạn mức (VND)',{exact:true}).fill('100000');
  await f.getByLabel('Chu kỳ',{exact:true}).selectOption('custom');
  await expect(f.getByRole('checkbox',{name:'Lặp lại mỗi kỳ'})).toHaveCount(0);
  await f.getByLabel('Từ ngày',{exact:true}).fill('2026-12-01');await f.getByLabel('Đến ngày',{exact:true}).fill('2026-12-31');
  await f.getByRole('radio',{name:'Chọn danh mục',exact:true}).check();
  await f.getByRole('button',{name:'Lưu ngân sách'}).click();await expect(f.getByRole('alert')).toContainText('Kiểm tra');
  page.once('dialog',d=>d.dismiss());await f.getByRole('button',{name:'Đóng',exact:true}).click();await expect(f).toBeVisible();
  await f.getByRole('radio',{name:'Tất cả danh mục',exact:true}).check();await f.getByRole('button',{name:'Lưu ngân sách'}).click();await expect(f).toHaveCount(0);
  await expect(card(page)).toContainText('600.000 ₫ / 100.000 ₫');await expect(card(page)).toContainText('Một kỳ');
});

test('DUC-9 AC-05/07: edit and delete linked expense recalculates confirmed budget',async({page})=>{
  await openBudgets(page);await add(page);
  await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await modal(page).getByRole('button',{name:/Đồ uống.*45\.000 ₫/}).click();
  await expect(modal(page)).toHaveAccessibleName('Chi tiết giao dịch');
  await modal(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await modal(page).getByLabel('Số tiền',{exact:true}).fill('65000');
  await modal(page).getByRole('button',{name:'Lưu giao dịch',exact:true}).click();
  await expect(modal(page)).toHaveCount(0);
  await expect(card(page)).toContainText('150.000 ₫ / 150.000 ₫');
  await expect(card(page)).toContainText('Đạt hạn mức');
  await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await modal(page).getByRole('button',{name:/Đồ uống.*65\.000 ₫/}).click();
  await modal(page).getByRole('button',{name:'Xóa giao dịch',exact:true}).click();
  await modal(page).getByRole('button',{name:'Xác nhận xóa',exact:true}).click();
  await expect(modal(page)).toHaveCount(0);
  await expect(card(page)).toContainText('85.000 ₫ / 150.000 ₫');
  await expect(card(page)).toContainText('Trong hạn mức');
});

test('DUC-9 AC-07: reschedule current budget and delete after confirmation, transactions unaffected',async({page})=>{
  await openBudgets(page);await add(page);
  await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await modal(page).getByRole('button',{name:'Chỉnh sửa ngân sách'}).click();
  await modal(page).getByLabel('Chu kỳ',{exact:true}).selectOption('custom');
  await modal(page).getByLabel('Từ ngày',{exact:true}).fill('2026-12-04');
  await modal(page).getByLabel('Đến ngày',{exact:true}).fill('2026-12-04');
  await modal(page).getByRole('button',{name:'Lưu ngân sách'}).click();
  await expect(modal(page)).toHaveAccessibleName('Chi tiết ngân sách: QA Ăn uống');
  await expect(modal(page)).toContainText('04/12/2026 – 04/12/2026');
  await expect(modal(page)).toContainText('130.000 ₫ / 150.000 ₫');
  await expect(modal(page).getByRole('button',{name:'Dừng lặp lại',exact:true})).toHaveCount(0);
  page.once('dialog',d=>d.dismiss());await modal(page).getByRole('button',{name:'Xóa ngân sách',exact:true}).click();await expect(modal(page)).toBeVisible();
  page.once('dialog',d=>d.accept());await modal(page).getByRole('button',{name:'Xóa ngân sách',exact:true}).click();
  await expect(modal(page)).toHaveCount(0);await expect(card(page)).toHaveCount(0);
  await nav(page,'Tổng quan');await expect(page.getByText('Chưa có ngân sách trong kỳ.',{exact:true})).toBeVisible();
  await nav(page,'Giao dịch');await page.getByRole('textbox',{name:'Tìm ghi chú'}).fill('Cà phê sáng');
  await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(1);
  await expect(page.locator('.mk-history-scroll .mk-history-row')).toContainText('45.000 ₫');
});

test('DUC-9 AC-12: selected unused account cannot be deleted until budget scope changes',async({page})=>{
  await nav(page,'Tài khoản');
  await page.getByRole('button',{name:'Thêm tài khoản',exact:true}).click();
  await modal(page).getByLabel('Tên tài khoản',{exact:true}).fill('QA Budget Cash');
  await modal(page).getByRole('group',{name:'Loại tài khoản'}).getByRole('button',{name:'Tiền mặt',exact:true}).click();
  await modal(page).getByLabel('Số dư ban đầu',{exact:true}).fill('0');
  await modal(page).getByRole('button',{name:'Tạo tài khoản'}).click();
  await expect(modal(page)).toHaveAccessibleName('Chi tiết tài khoản');
  await modal(page).getByRole('button',{name:'Đóng chi tiết tài khoản'}).click();
  await openBudgets(page);await page.getByRole('button',{name:'Thêm ngân sách',exact:true}).click();
  await modal(page).getByLabel('Tên ngân sách',{exact:true}).fill('QA Ăn uống');
  await modal(page).getByLabel('Hạn mức (VND)',{exact:true}).fill('150000');
  await modal(page).getByRole('radio',{name:'Chọn tài khoản',exact:true}).check();
  await modal(page).getByRole('checkbox',{name:'QA Budget Cash',exact:true}).check();
  await modal(page).getByRole('button',{name:'Lưu ngân sách',exact:true}).click();
  await expect(modal(page)).toHaveCount(0);
  const accountRow=page.locator('.mk-account-row').filter({has:page.getByText('QA Budget Cash',{exact:true})});
  const openDelete=async()=>{
    await accountRow.click();await expect(modal(page)).toHaveAccessibleName('Chi tiết tài khoản');
    await modal(page).getByRole('button',{name:'Tùy chọn tài khoản'}).click();
    await modal(page).getByRole('menuitem',{name:'Xóa tài khoản',exact:true}).click();
  };
  await nav(page,'Tài khoản');await openDelete();
  await expect(modal(page)).toContainText('Tài khoản còn được ngân sách tham chiếu');
  await expect(modal(page).getByRole('button',{name:'Xác nhận xóa'})).toHaveCount(0);
  await modal(page).getByRole('button',{name:'Đã hiểu'}).click();
  // Closing the account action returns to account detail if still selected.
  const closeDetail=modal(page).getByRole('button',{name:'Đóng chi tiết tài khoản'});
  if(await closeDetail.isVisible())await closeDetail.click();
  await openBudgets(page);await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await modal(page).getByRole('button',{name:'Chỉnh sửa ngân sách'}).click();
  await modal(page).getByRole('radio',{name:'Tất cả tài khoản',exact:true}).check();
  await modal(page).getByRole('button',{name:'Lưu ngân sách'}).click();
  await expect(modal(page)).toHaveAccessibleName('Chi tiết ngân sách: QA Ăn uống');
  await modal(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await nav(page,'Tài khoản');await openDelete();
  // Existing account confirmation uses "Xóa" for a zero-balance unused account;
  // "Xác nhận xóa" is reserved for nonzero-balance confirmation.
  await expect(modal(page)).toHaveAccessibleName('Xóa tài khoản');
  await modal(page).getByRole('button',{name:'Xóa',exact:true}).click();await expect(modal(page)).toHaveCount(0);
  await expect(accountRow).toHaveCount(0);
  await openBudgets(page);await expect(card(page)).toBeVisible();
});
