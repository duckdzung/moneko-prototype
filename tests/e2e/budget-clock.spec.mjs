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
test('DUC-9 AC-08/09/13: mock clock opens new month, history remains live, stopped repeat does not roll again',async({page})=>{
  await page.clock.install({time:new Date('2026-12-31T16:58:00Z')});
  await page.goto('/');await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  await openBudgets(page);await add(page);
  await expect(card(page)).toContainText('130.000 ₫ / 150.000 ₫');
  await page.clock.fastForward(180000);
  await expect(card(page)).toContainText('01/01/2027 – 31/01/2027');
  await expect(card(page)).toContainText('0 ₫ / 150.000 ₫');
  await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await expect(modal(page).getByRole('heading',{name:'Lịch sử các kỳ'})).toBeVisible();
  await modal(page).getByRole('button',{name:/01\/12\/2026 – 31\/12\/2026/}).click();
  await expect(modal(page)).toContainText('130.000 ₫ / 150.000 ₫');
  await expect(modal(page).getByRole('button',{name:'Chỉnh sửa ngân sách'})).toHaveCount(0);
  await modal(page).getByRole('button',{name:/01\/01\/2027 – 31\/01\/2027/}).click();
  await modal(page).getByRole('button',{name:'Chỉnh sửa ngân sách'}).click();
  await modal(page).getByLabel('Chu kỳ',{exact:true}).selectOption('custom');
  await modal(page).getByLabel('Từ ngày',{exact:true}).fill('2026-12-01');
  await modal(page).getByLabel('Đến ngày',{exact:true}).fill('2027-01-31');
  await modal(page).getByRole('button',{name:'Lưu ngân sách'}).click();
  await expect(modal(page).getByRole('alert')).toContainText('chồng lấn');
  page.once('dialog',d=>d.accept());await modal(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(modal(page)).toHaveAccessibleName('Chi tiết ngân sách: QA Ăn uống');
  page.once('dialog',d=>d.accept());await modal(page).getByRole('button',{name:'Dừng lặp lại',exact:true}).click();
  await expect(modal(page).getByText('Đã dừng lặp lại',{exact:true})).toBeVisible();
  await modal(page).getByRole('button',{name:'Đóng',exact:true}).click();
  // Jump wall-clock time without advancing HTTP timeout timers by weeks.
  // The first rollover above already exercises the automatic root interval.
  // The subsequent focus refresh exercises the same sync command, with real
  // network time to receive its response before evaluating the ended phase.
  await expect(page.getByRole('button',{name:'Thêm ngân sách',exact:true})).toBeEnabled();
  await page.clock.setSystemTime(new Date('2027-02-01T05:00:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('button',{name:'Đối chiếu dữ liệu',exact:true})).toHaveCount(0);
  await expect(card(page)).toContainText('Đã kết thúc');
  await expect(card(page)).toContainText('01/01/2027 – 31/01/2027');
  await card(page).getByRole('button',{name:/Chi tiết/}).click();
  await expect(modal(page).getByRole('button',{name:/01\/02\/2027 – 28\/02\/2027/})).toHaveCount(0);
});
