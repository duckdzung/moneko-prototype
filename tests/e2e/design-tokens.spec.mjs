import { test, expect } from '@playwright/test';

test('DUC-15: semantic CSS tokens resolve and shell breakpoints remain stable', async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  await page.goto('/');
  await expect(page.getByRole('heading', {name:'Tổng quan', exact:true})).toBeVisible();
  const actual=await page.evaluate(() => {
    const root=getComputedStyle(document.documentElement);
    const app=getComputedStyle(document.querySelector('.mk'));
    const read=name=>root.getPropertyValue('--mk-'+name).trim().toLowerCase();
    return {primary:read('primary'),background:read('background'),income:read('income'),expense:read('expense'),bg:app.backgroundColor,fg:app.color};
  });
  expect(actual).toEqual({primary:'#80604b',background:'#f8f4ed',income:'#26794f',expense:'#b24949',bg:'rgb(248, 244, 237)',fg:'rgb(66, 51, 41)'});
  for (const width of [320, 390, 767, 768, 1023, 1024, 1440]) {
    await page.setViewportSize({width,height:844});
    await expect(page.locator('.mk-side')).toHaveCount(1);
    if(width>=1024) {
      await expect(page.locator('.mk-side')).toBeVisible();
      await expect(page.locator('.mk-bottom')).toBeHidden();
    } else {
      await expect(page.locator('.mk-side')).toBeHidden();
      await expect(page.locator('.mk-bottom')).toBeVisible();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
