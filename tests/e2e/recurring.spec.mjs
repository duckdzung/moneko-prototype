import { test, expect } from '@playwright/test';

const dialog=page=>page.getByRole('dialog');
const vnd=n=>n.toLocaleString('vi-VN')+' ₫';
const nav=(page,name)=>page.locator('nav:visible').getByRole('button',{name,exact:true}).click();
const ruleCards=page=>page.locator('.mk-rule-card');
const historyRows=page=>page.locator('.mk-history-scroll .mk-history-row');
async function recurring(page){
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Giao dịch định kỳ',exact:true})).toBeVisible();
}
async function history(page,note){
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Lịch sử',exact:true}).click();
  await page.getByRole('textbox',{name:'Tìm ghi chú'}).fill(note);
}
async function selectAccount(page,label,name){
  await dialog(page).getByRole('combobox',{name:label,exact:true}).click();
  await dialog(page).getByRole('option',{name,exact:true}).click();
}
async function category(page,name,label='Danh mục'){
  await dialog(page).getByRole('button',{name:new RegExp('^'+label+' ')}).click();
  await dialog(page).getByRole('textbox',{name:'Tìm danh mục'}).fill(name);
  await dialog(page).getByRole('button',{name,exact:true}).click();
}
async function newRule(page,{kind='Chi tiêu',amount=1000,cat='Y tế',account='Tiền mặt',target='Ví điện tử',fee=0,note='QA recurring',start='2026-12-04',end='',interval=1,unit='ngày'}={}){
  await page.locator('.mk-recurring-top').getByRole('button',{name:'Thêm',exact:true}).click();
  await expect(dialog(page)).toHaveAccessibleName('Quy tắc định kỳ');
  await dialog(page).getByRole('button',{name:kind,exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill(String(amount));
  await selectAccount(page,kind==='Chuyển khoản'?'Tài khoản nguồn':'Tài khoản',account);
  if(kind==='Chuyển khoản'){
    await selectAccount(page,'Tài khoản đích',target);
    await dialog(page).getByLabel('Phí chuyển tiền',{exact:true}).fill(String(fee));
  }else await category(page,cat);
  await dialog(page).getByLabel('Ghi chú (không bắt buộc)').fill(note);
  await dialog(page).getByLabel('Lặp mỗi',{exact:true}).fill(String(interval));
  await dialog(page).getByRole('button',{name:unit,exact:true}).click();
  await dialog(page).getByLabel('Ngày bắt đầu',{exact:true}).fill(start);
  await dialog(page).getByLabel('Ngày kết thúc (không bắt buộc)',{exact:true}).fill(end);
}
async function saveRule(page){
  await dialog(page).getByRole('button',{name:'Lưu quy tắc',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function openRule(page,name,amount){
  let card=ruleCards(page).filter({has:page.getByText(name,{exact:true})});
  if(amount!==undefined)card=card.filter({hasText:vnd(amount)});
  await card.click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết định kỳ');
}
async function closeRule(page){await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();await expect(dialog(page)).toHaveCount(0);}
async function pauseFixtures(page){
  for(const name of ['Lương','Nhà ở']){
    await openRule(page,name);
    await dialog(page).getByRole('button',{name:'Tạm dừng',exact:true}).click();
    await closeRule(page);
  }
}
async function advance(page,day){
  await page.clock.setFixedTime(new Date(day+'T05:00:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
}
async function count(page,note,count){
  await history(page,note);
  await expect(historyRows(page)).toHaveCount(count);
}
test.beforeEach(async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.__recurringErrors=errors;
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  await recurring(page);
});
test.afterEach(async({page})=>expect(page.__recurringErrors??[]).toEqual([]));

test('DUC-8 AC-01/03/04: invalid cycle, today income and transfer fee, immediate balances',async({page})=>{
  await newRule(page,{kind:'Thu nhập',cat:'Thưởng',amount:5000,note:'QA income',interval:0});
  await dialog(page).getByRole('button',{name:'Lưu quy tắc'}).click();
  await expect(dialog(page).getByRole('alert')).toContainText('chu kỳ');
  await dialog(page).getByLabel('Lặp mỗi',{exact:true}).fill('2');await saveRule(page);
  await newRule(page,{kind:'Chuyển khoản',amount:2000000,fee:1000,note:'QA transfer'});
  await saveRule(page);
  await nav(page,'Tổng quan');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(43504000));
  await expect(page.locator('.mk-metric strong').nth(0)).toHaveText(vnd(20005000));
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText(vnd(601000));
  await count(page,'QA transfer',1);
  await historyRows(page).first().click();
  await expect(dialog(page).getByText(vnd(1000),{exact:true})).toBeVisible();
});
test('DUC-8 AC-05: past periods opt-in, today always generated, skipped dates never replayed',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{start:'2026-12-01',note:'QA backfill'});
  await dialog(page).getByRole('button',{name:'Lưu quy tắc'}).click();
  await expect(dialog(page).getByRole('heading',{name:'Các kỳ đã qua'})).toBeVisible();
  const boxes=dialog(page).getByRole('checkbox');
  await expect(boxes).toHaveCount(3);
  for(const box of await boxes.all())await expect(box).not.toBeChecked();
  await dialog(page).getByRole('checkbox',{name:/02\/12\/2026/}).check();
  await dialog(page).getByRole('button',{name:'Xác nhận (1 kỳ quá khứ)',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
  await count(page,'QA backfill',2);
  await expect(page.locator('.mk-history-day h2')).toHaveText(['Hôm nay, 04/12/2026','02/12/2026']);
  await advance(page,'2026-12-05');await expect(historyRows(page)).toHaveCount(3);
  await advance(page,'2026-12-05');await expect(historyRows(page)).toHaveCount(3);
});
test('DUC-8 AC-04/08/09/10: catch-up at root outside recurring view, inclusive end, no duplicate ticks',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{start:'2026-12-05',end:'2026-12-07',note:'QA catchup'});await saveRule(page);
  await nav(page,'Tổng quan');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(43500000));
  await advance(page,'2026-12-07');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(43497000));
  await advance(page,'2026-12-08');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(43497000));
  await count(page,'QA catchup',3);
  const ids=await historyRows(page).evaluateAll(els=>els.map(e=>e.dataset.transactionId));
  expect(new Set(ids).size).toBe(3);
  await recurring(page);await openRule(page,'Y tế',1000);
  await expect(dialog(page).locator('.mk-rule-status')).toHaveText('Đã kết thúc');
  await expect(dialog(page).locator('.mk-occurrence-link')).toHaveCount(3);
});
test('DUC-8 AC-08: pause skips intervening dates; resume starts after business today',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{note:'QA pause'});await saveRule(page);
  await openRule(page,'Y tế',1000);
  await dialog(page).getByRole('button',{name:'Tạm dừng',exact:true}).click();
  await expect(dialog(page).locator('.mk-rule-status')).toHaveText('Tạm dừng');
  await closeRule(page);await advance(page,'2026-12-07');
  await count(page,'QA pause',1);
  await recurring(page);await openRule(page,'Y tế',1000);
  await dialog(page).getByRole('button',{name:'Tiếp tục',exact:true}).click();
  await expect(dialog(page).getByText('08/12/2026',{exact:true})).toBeVisible();
  await closeRule(page);
  await advance(page,'2026-12-07');await count(page,'QA pause',1);
  await advance(page,'2026-12-08');await expect(historyRows(page)).toHaveCount(2);
  await expect(page.locator('.mk-history-day h2')).toHaveText(['Hôm nay, 08/12/2026','04/12/2026']);
});
test('DUC-8 AC-07: edit applies only future periods; generated row amount remains unchanged',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{note:'QA edit'});await saveRule(page);
  await advance(page,'2026-12-05');
  await openRule(page,'Y tế',1000);
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('2500');
  await saveRule(page);
  await advance(page,'2026-12-06');await count(page,'QA edit',3);
  await expect(historyRows(page).nth(0)).toContainText(vnd(2500));
  await expect(historyRows(page).nth(1)).toContainText(vnd(1000));
  await expect(historyRows(page).nth(2)).toContainText(vnd(1000));
});
test('DUC-8 AC-10/11/12: linked occurrence edit/delete independent; deleted period not recreated; rule delete retains rows',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{note:'QA linked'});await saveRule(page);
  await openRule(page,'Y tế',1000);
  await dialog(page).getByRole('button',{name:/04\/12\/2026 · Đã ghi nhận/}).click();
  await expect(dialog(page)).toHaveAccessibleName('Chi tiết giao dịch');
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('2000');
  await dialog(page).getByLabel('Ngày giao dịch',{exact:true}).fill('2026-12-03');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await openRule(page,'Y tế',1000);
  await dialog(page).getByRole('button',{name:/04\/12\/2026 · Đã ghi nhận/}).click();
  await expect(dialog(page).getByText('03/12/2026',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Xóa giao dịch',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận xóa',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
  await advance(page,'2026-12-04');
  await openRule(page,'Y tế',1000);
  await expect(dialog(page).getByText('04/12/2026 · Giao dịch đã xóa',{exact:true})).toBeVisible();
  await closeRule(page);await advance(page,'2026-12-05');
  await openRule(page,'Y tế',1000);
  await expect(dialog(page).locator('.mk-occurrence-link')).toHaveCount(1);
  await dialog(page).getByRole('button',{name:'Xóa quy tắc',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận xóa',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
  await advance(page,'2026-12-06');await count(page,'QA linked',1);
  await expect(page.locator('.mk-history-day h2')).toHaveText('Hôm qua, 05/12/2026');
});
test('DUC-8 AC-02/06: monthly clamp through February and March, original anchor retained',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{start:'2027-01-31',unit:'tháng',note:'QA anchor'});await saveRule(page);
  await advance(page,'2027-02-28');await openRule(page,'Y tế',1000);
  await expect(dialog(page).locator('.mk-occurrence-link')).toHaveCount(2);
  await expect(dialog(page).getByText('31/03/2027',{exact:true})).toBeVisible();
  await closeRule(page);await advance(page,'2027-03-31');
  await openRule(page,'Y tế',1000);
  await expect(dialog(page).locator('.mk-occurrence-link')).toHaveText(['31/03/2027 · Đã ghi nhận','28/02/2027 · Đã ghi nhận','31/01/2027 · Đã ghi nhận']);
});
test('DUC-8: atomic batch failure retains cursor and retry notice, delete invalid rule clears error',async({page})=>{
  await pauseFixtures(page);
  await newRule(page,{start:'2026-12-05',amount:Number.MAX_SAFE_INTEGER-1,note:'QA exposure'});await saveRule(page);
  await advance(page,'2026-12-05');
  const error=page.locator('.mk-recurring-error');
  await expect(error).toContainText('Chưa xử lý được kỳ định kỳ');
  await error.getByRole('button',{name:'Thử lại',exact:true}).click();
  await expect(error).toBeVisible();
  await openRule(page,'Y tế',Number.MAX_SAFE_INTEGER-1);
  const nextDue=dialog(page).locator('dt').filter({hasText:/^Kỳ tiếp theo$/}).locator('xpath=following-sibling::dd[1]');
  await expect(nextDue).toHaveText('05/12/2026');
  await expect(dialog(page).locator('.mk-occurrence-link')).toHaveCount(0);
  await dialog(page).getByRole('button',{name:'Tạm dừng',exact:true}).click();
  await expect(dialog(page).getByRole('alert')).toBeVisible();
  await expect(dialog(page).locator('.mk-rule-status')).toHaveText('Đang hoạt động');
  await expect(nextDue).toHaveText('05/12/2026');
  await expect(dialog(page).locator('.mk-occurrence-link')).toHaveCount(0);
  await dialog(page).getByRole('button',{name:'Xóa quy tắc',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận xóa',exact:true}).click();
  await expect(error).toHaveCount(0);await count(page,'QA exposure',0);
});
