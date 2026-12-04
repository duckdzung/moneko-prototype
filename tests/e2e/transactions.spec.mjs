import { test, expect } from '@playwright/test';

const dialog=page=>page.getByRole('dialog');
const rows=page=>page.locator('.mk-history-scroll .mk-history-row');
const vnd=n=>n.toLocaleString('vi-VN')+' ₫';
const nav=(page,name)=>page.locator('nav:visible').getByRole('button',{name,exact:true}).click();
const search=(page,note)=>page.getByRole('textbox',{name:'Tìm ghi chú'}).fill(note);
const total=async(page,income,expense)=>{
  await expect(page.locator('.mk-history-totals strong').nth(0)).toHaveText(vnd(income));
  await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText(vnd(expense));
};
async function quick(page){
  await page.getByRole('button',{name:'Thêm giao dịch',exact:true}).filter({visible:true}).first().click();
  await expect(dialog(page)).toHaveAccessibleName('Thêm giao dịch');
}
async function chooseAccount(page,label,name){
  await dialog(page).getByRole('combobox',{name:label,exact:true}).click();
  await dialog(page).getByRole('option',{name,exact:true}).click();
}
async function chooseCategory(page,name,label='Danh mục'){
  await dialog(page).getByRole('button',{name:new RegExp('^'+label+' ')}).click();
  await dialog(page).getByRole('textbox',{name:'Tìm danh mục'}).fill(name);
  await dialog(page).getByRole('button',{name,exact:true}).click();
}
async function save(page){
  await dialog(page).getByRole('button',{name:'Lưu giao dịch',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function fill(page,{kind='Chi tiêu',amount=100,account='Tiền mặt',category='Bữa ăn',note='',date='2026-12-04'}={}){
  await dialog(page).getByRole('button',{name:kind,exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill(String(amount));
  await chooseAccount(page,kind==='Chuyển khoản'?'Tài khoản nguồn':'Tài khoản',account);
  if(kind!=='Chuyển khoản')await chooseCategory(page,category);
  await dialog(page).getByLabel('Ngày giao dịch',{exact:true}).fill(date);
  await dialog(page).getByLabel('Ghi chú (không bắt buộc)',{exact:true}).fill(note);
}
async function cancel(page,dirty=false){
  if(dirty)page.once('dialog',d=>d.accept());
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function balance(page,n){
  await nav(page,'Tổng quan');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(n));
}
async function archiveCash(page){
  await nav(page,'Tài khoản');
  await page.locator('.mk-account-row').filter({has:page.getByText('Tiền mặt',{exact:true})}).click();
  await dialog(page).getByRole('button',{name:'Điều chỉnh số dư',exact:true}).click();
  await dialog(page).getByLabel('Số dư thực tế').fill('0');
  await dialog(page).getByRole('button',{name:'Xác nhận điều chỉnh'}).click();
  await expect(dialog(page).locator('.mk-account-hero strong')).toHaveText(vnd(0));
  await dialog(page).getByRole('button',{name:'Tùy chọn tài khoản'}).click();
  await dialog(page).getByRole('menuitem',{name:'Lưu trữ tài khoản',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Lưu trữ',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
test.beforeEach(async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.__txErrors=errors;
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
});
test.afterEach(async({page})=>expect(page.__txErrors??[]).toEqual([]));

test('DUC-7 AC-01/02/03/04: invalid draft, create, edit income type and account with stable ID, delete',async({page})=>{
  await nav(page,'Giao dịch');await quick(page);
  await expect(dialog(page).getByLabel('Ngày giao dịch')).toHaveValue('2026-12-04');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page).getByRole('alert')).toContainText('số tiền');
  await fill(page,{amount:250000,note:'QA đổi loại'});
  await save(page);await search(page,'qa doi loai');
  await expect(rows(page)).toHaveCount(1);
  const id=await rows(page).first().getAttribute('data-transaction-id');
  expect(id).toBeTruthy();
  await total(page,0,250000);
  await rows(page).first().click();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Thu nhập',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục Chọn danh mục/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page).getByRole('alert')).toContainText('danh mục');
  await chooseCategory(page,'Lương');
  await chooseAccount(page,'Tài khoản','Ngân hàng');
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('350000');
  await save(page);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toHaveAttribute('data-transaction-id',id);
  await expect(page.getByRole('textbox',{name:'Tìm ghi chú'})).toHaveValue('qa doi loai');
  await total(page,350000,0);
  await rows(page).first().click();
  await dialog(page).getByRole('button',{name:'Xóa giao dịch',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Hủy',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xóa giao dịch',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận xóa',exact:true}).click();
  await expect(rows(page)).toHaveCount(0);await total(page,0,0);
  await balance(page,43500000);
});
test('DUC-7 AC-05: duplicate income and expense retain data, fresh ID and today, no auto-save',async({page})=>{
  await nav(page,'Giao dịch');
  for(const item of [{note:'Cà phê sáng',amount:'45.000',kind:'expense'},{note:'Lương tháng 12',amount:'20.000.000',kind:'income'}]){
    await search(page,item.note);await expect(rows(page)).toHaveCount(1);
    const id=await rows(page).first().getAttribute('data-transaction-id');
    await rows(page).first().click();
    await dialog(page).getByRole('button',{name:'Sao chép',exact:true}).click();
    await expect(dialog(page)).toHaveAccessibleName('Sao chép giao dịch');
    await expect(dialog(page).getByLabel('Số tiền',{exact:true})).toHaveValue(item.amount);
    await expect(dialog(page).getByLabel('Ngày giao dịch')).toHaveValue('2026-12-04');
    await cancel(page);await expect(rows(page)).toHaveCount(1);
    await rows(page).first().click();await dialog(page).getByRole('button',{name:'Sao chép',exact:true}).click();await save(page);
    await expect(rows(page)).toHaveCount(2);
    const ids=await rows(page).evaluateAll(els=>els.map(e=>e.dataset.transactionId));
    expect(new Set(ids).size).toBe(2);expect(ids).toContain(id);
  }
  await balance(page,63455000);
});
test('DUC-7 AC-06/07/08/09: future date immediate balance, insufficient funds warning and combined date/note/category/account filters',async({page})=>{
  await quick(page);await fill(page,{amount:2000000,note:'QA tương lai',date:'2027-01-02'});
  await expect(dialog(page).getByText(/Giao dịch có thể làm số dư âm/)).toBeVisible();
  await save(page);
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(41500000));
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText(vnd(600000));
  await nav(page,'Giao dịch');await search(page,'qa tuong lai');await expect(rows(page)).toHaveCount(0);
  await page.getByRole('button',{name:/^Bộ lọc/}).click();
  await dialog(page).getByRole('button',{name:'Khoảng ngày tùy chỉnh',exact:true}).click();
  await dialog(page).getByLabel('Từ ngày').fill('2027-01-01');
  await dialog(page).getByLabel('Đến ngày').fill('2027-01-31');
  await dialog(page).getByRole('button',{name:'Chi tiêu',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Tiền mặt',exact:true}).click();
  await chooseCategory(page,'Ăn uống');
  await dialog(page).getByRole('button',{name:'Áp dụng',exact:true}).click();
  await expect(rows(page)).toHaveCount(1);await total(page,0,2000000);
  await expect(page.locator('.mk-history-day h2')).toHaveText('02/01/2027');
  await rows(page).first().click();await dialog(page).getByRole('button',{name:'Đóng chi tiết'}).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByRole('textbox',{name:'Tìm ghi chú'})).toHaveValue('qa tuong lai');
});
test('DUC-7 AC-10: archived source expense remains read-only; duplicate requires explicit active account',async({page})=>{
  await archiveCash(page);await nav(page,'Giao dịch');await search(page,'Cà phê sáng');
  await expect(rows(page)).toHaveCount(1);
  const originalId=await rows(page).first().getAttribute('data-transaction-id');
  await rows(page).first().click();
  await expect(dialog(page).getByText(/Giao dịch chỉ đọc/)).toBeVisible();
  await expect(dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true})).toHaveCount(0);
  await expect(dialog(page).getByRole('button',{name:'Xóa giao dịch',exact:true})).toHaveCount(0);
  await dialog(page).getByRole('button',{name:'Sao chép',exact:true}).click();
  await expect(dialog(page).getByRole('combobox',{name:'Tài khoản',exact:true})).toContainText('Chọn tài khoản');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page).getByRole('alert')).toContainText('tài khoản');
  await chooseAccount(page,'Tài khoản','Ngân hàng');await save(page);
  await expect(rows(page)).toHaveCount(2);
  await rows(page).filter({hasText:'Đã lưu trữ'}).click();
  await expect(dialog(page).getByText(/Giao dịch chỉ đọc/)).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng chi tiết'}).click();
  expect(await rows(page).evaluateAll(els=>els.map(e=>e.dataset.transactionId))).toContain(originalId);
});
test('DUC-12: default account follows successful manual save; cancel, failed save and edit do not change recent categories',async({page})=>{
  await quick(page);
  await fill(page,{account:'Ví điện tử',category:'Y tế',amount:12000,note:'QA recent'});
  await save(page);
  await quick(page);
  await expect(dialog(page).getByRole('combobox',{name:'Tài khoản',exact:true})).toContainText('Ví điện tử');
  await expect(dialog(page).locator('.mk-recent-item b')).toHaveText(['Y tế','Đồ uống','Bữa ăn']);
  await chooseAccount(page,'Tài khoản','Ngân hàng');await chooseCategory(page,'Sách');
  await cancel(page,true);await quick(page);
  await expect(dialog(page).getByRole('combobox',{name:'Tài khoản',exact:true})).toContainText('Ví điện tử');
  await expect(dialog(page).locator('.mk-recent-item b')).toHaveText(['Y tế','Đồ uống','Bữa ăn']);
  await cancel(page);await nav(page,'Giao dịch');await search(page,'QA recent');
  await rows(page).first().click();await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await chooseCategory(page,'Sách');await expect(dialog(page).locator('.mk-recent-item')).toHaveCount(0);await save(page);
  await quick(page);await expect(dialog(page).locator('.mk-recent-item b')).toHaveText(['Y tế','Đồ uống','Bữa ăn']);await cancel(page);
});
test('DUC-7 AC-05/11: transfer duplicate includes fee, archived target cleared, no duplicate adjustment',async({page})=>{
  await quick(page);await fill(page,{kind:'Chuyển khoản',amount:100000,account:'Ngân hàng',note:'QA transfer'});
  await chooseAccount(page,'Tài khoản đích','Tiền mặt');
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('1000');
  await save(page);await archiveCash(page);await nav(page,'Giao dịch');await search(page,'QA transfer');
  await expect(rows(page)).toHaveCount(1);await rows(page).first().click();
  await dialog(page).getByRole('button',{name:'Sao chép',exact:true}).click();
  await expect(dialog(page).getByRole('combobox',{name:'Tài khoản nguồn'})).toContainText('Ngân hàng');
  await expect(dialog(page).getByRole('combobox',{name:'Tài khoản đích'})).toContainText('Chọn tài khoản');
  await expect(dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)')).toHaveValue('1.000');
  await chooseAccount(page,'Tài khoản đích','Ví điện tử');await save(page);
  await expect(rows(page)).toHaveCount(2);await total(page,0,2000);
  await search(page,'');await rows(page).filter({hasText:'Điều chỉnh số dư'}).first().click();
  await expect(dialog(page).getByRole('button',{name:'Sao chép',exact:true})).toHaveCount(0);
});
test('DUC-12: modal keyboard trap, dirty confirmation and double submit guard',async({page})=>{
  await quick(page);const form=dialog(page);
  await form.getByRole('button',{name:'Đóng',exact:true}).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(form.getByRole('button',{name:'Lưu giao dịch'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(form.getByRole('button',{name:'Đóng',exact:true})).toBeFocused();
  await fill(page,{amount:4200,note:'QA submit'});
  page.once('dialog',d=>d.dismiss());
  await form.getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(form.getByLabel('Số tiền')).toHaveValue('4.200');
  await form.evaluate(el=>{el.requestSubmit();el.requestSubmit();});
  await expect(form).toHaveCount(0);
  await nav(page,'Giao dịch');await search(page,'QA submit');await expect(rows(page)).toHaveCount(1);
});

test('DUC-7 AC-06/08/09: past transaction counted in its own month; date range validation and sorted history',async({page})=>{
  await quick(page);await fill(page,{amount:17000,date:'2026-11-28',note:'QA past'});
  await save(page);await expect(page.locator('.mk-balance strong')).toHaveText(vnd(43483000));
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText(vnd(600000));
  await nav(page,'Giao dịch');await search(page,'QA past');await expect(rows(page)).toHaveCount(0);
  await page.getByRole('button',{name:'Tháng trước',exact:true}).click();
  await expect(rows(page)).toHaveCount(1);await total(page,0,17000);
  await search(page,'');await page.getByRole('button',{name:/^Bộ lọc/}).click();
  await dialog(page).getByRole('button',{name:'Khoảng ngày tùy chỉnh',exact:true}).click();
  await dialog(page).getByLabel('Từ ngày').fill('2026-12-05');await dialog(page).getByLabel('Đến ngày').fill('2026-11-01');
  await expect(dialog(page).getByRole('button',{name:'Áp dụng',exact:true})).toBeDisabled();
  await dialog(page).getByLabel('Từ ngày').fill('2026-11-01');await dialog(page).getByLabel('Đến ngày').fill('2026-12-31');
  await dialog(page).getByRole('button',{name:'Áp dụng',exact:true}).click();
  await expect(rows(page)).toHaveCount(6);await total(page,20000000,617000);
  await expect(page.locator('.mk-history-day h2')).toHaveText(['Hôm nay, 04/12/2026','Hôm qua, 03/12/2026','02/12/2026','01/12/2026','28/11/2026']);
});
