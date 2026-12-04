import { test, expect } from '@playwright/test';

const vnd=n=>n.toLocaleString('vi-VN')+' ₫';
const nav=(page,name)=>page.locator('nav:visible').getByRole('button',{name,exact:true}).click();

test('DUC-8 AC-04/09: initialization catches up existing active sample rule, focus does not replay',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-06T05:00:00Z'));
  await page.goto('/');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(39000000));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(39000000));
  await nav(page,'Giao dịch');
  await page.getByRole('textbox',{name:'Tìm ghi chú'}).fill('Tiền nhà');
  await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(1);
  await expect(page.locator('.mk-history-day h2')).toHaveText('Hôm qua, 05/12/2026');
});

test('DUC-8 AC-04/10: timer detects Vietnam midnight without navigation or focus event',async({page})=>{
  await page.clock.install({time:new Date('2026-12-04T16:58:00Z')});
  await page.goto('/');
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(43500000));
  await page.clock.fastForward(180000);
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(39000000));
  await page.clock.fastForward(60000);
  await expect(page.locator('.mk-balance strong')).toHaveText(vnd(39000000));
  await nav(page,'Giao dịch');
  await page.getByRole('textbox',{name:'Tìm ghi chú'}).fill('Tiền nhà');
  await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(1);
  await expect(page.locator('.mk-history-day h2')).toHaveText('Hôm nay, 05/12/2026');
});
