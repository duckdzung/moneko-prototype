import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

test('capture approved seed views for review', async ({ page, browser }, info) => {
  const errors = [];
  const fonts = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.request().resourceType() === 'font') {
      fonts.push(response.body().then(body => ({
        url: response.url(),
        sha256: createHash('sha256').update(body).digest('hex')
      })));
    }
  });
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  await page.goto('/?shouldSkipAnimations=true');
  const heading = name => page.getByRole('heading', { name, exact: true });
  const nav = name => page.locator('nav:visible').getByRole('button', { name, exact: true }).click();
  const shot = async name => {
    const loaded = await page.evaluate(async () => {
      const faces = await document.fonts.load('400 14px "Nunito Sans"', 'Tiếng Việt Moneko');
      await document.fonts.ready;
      return faces.length > 0 && faces.every(face => face.status === 'loaded');
    });
    expect(loaded, 'Do not silently capture fallback fonts').toBe(true);
    await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled', caret: 'hide' });
  };
  await expect(heading('Tổng quan')).toBeVisible();
  await shot('overview');
  await nav('Tài khoản');
  await expect(heading('Tài khoản')).toBeVisible();
  await shot('accounts');
  await nav('Giao dịch');
  await page.getByRole('button', { name: 'Lịch sử', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Tìm ghi chú' })).toBeVisible();
  await shot('transactions');
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Thêm giao dịch');
  await shot('quick-add');
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Định kỳ', exact: true }).click();
  await expect(heading('Giao dịch định kỳ')).toBeVisible();
  await shot('recurring');
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).filter({ visible: true }).click();
  await page.getByRole('button', { name: /^Danh mục Quản lý/ }).click();
  await expect(heading('Danh mục')).toBeVisible();
  await shot('categories');
    await nav('Phân tích');await expect(heading('Ngân sách')).toBeVisible();await shot('budgets-empty');
    await page.getByRole('button',{name:'Thêm ngân sách',exact:true}).click();
    const budgetForm=page.getByRole('dialog',{name:'Thêm ngân sách'});await expect(budgetForm).toBeVisible();
    await budgetForm.getByLabel('Tên ngân sách',{exact:true}).fill('Ăn uống');
    await budgetForm.getByLabel('Hạn mức (VND)',{exact:true}).fill('150000');
    await budgetForm.getByRole('radio',{name:'Chọn danh mục',exact:true}).check();
    await budgetForm.getByRole('checkbox',{name:'Ăn uống',exact:true}).check();
    await shot('budget-form');
    await budgetForm.getByRole('button',{name:'Lưu ngân sách'}).click();await expect(budgetForm).toHaveCount(0);
    await expect(page.getByRole('progressbar',{name:'Ăn uống'})).toBeVisible();await shot('budgets-active');
    await page.locator('[data-budget-id]').getByRole('button',{name:/Chi tiết/}).click();
    await expect(page.getByRole('dialog',{name:'Chi tiết ngân sách: Ăn uống'})).toBeVisible();await shot('budget-detail');
    await page.getByRole('dialog').getByRole('button',{name:'Chỉnh sửa ngân sách'}).click();
    await page.getByRole('dialog').getByLabel('Chu kỳ',{exact:true}).selectOption('custom');
    await shot('budget-edit-custom');
    page.once('dialog',d=>d.accept());await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    await page.getByRole('group',{name:'Phân tích',exact:true}).getByRole('button',{name:'Báo cáo',exact:true}).click();
    await expect(heading('Báo cáo')).toBeVisible();await shot('reports-default');
    const reportsFilter=page.getByRole('region',{name:'Bộ lọc báo cáo'});
    await reportsFilter.getByRole('radio',{name:'Chọn tài khoản',exact:true}).check();
    await reportsFilter.getByRole('checkbox',{name:'Tiền mặt',exact:true}).check();
    await reportsFilter.getByLabel('Thời gian',{exact:true}).selectOption('custom');
    await reportsFilter.getByLabel('Từ ngày',{exact:true}).fill('2026-12-01');
    await reportsFilter.getByLabel('Đến ngày',{exact:true}).fill('2026-12-07');
    await shot('reports-filter');
    await page.getByRole('region',{name:'Cơ cấu danh mục',exact:true}).getByRole('button',{name:/Ăn uống.*130\.000 ₫/}).click();
    await shot('reports-category');
    await page.getByRole('region',{name:'Cơ cấu danh mục',exact:true}).getByRole('button',{name:/Đồ uống.*45\.000 ₫/}).click();
    await expect(page.getByRole('dialog',{name:'Giao dịch báo cáo'})).toBeVisible();await shot('reports-drilldown');
    await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    const trend=page.getByRole('region',{name:'Dòng tiền theo thời gian',exact:true});
    await trend.scrollIntoViewIfNeeded();await shot('reports-trend');
    await page.getByRole('region',{name:'Biến động số dư',exact:true}).scrollIntoViewIfNeeded();await shot('reports-balance');

  const fontFiles = await Promise.all(fonts);
  expect(fontFiles.length, 'Record actual font bytes for repeatability').toBeGreaterThan(0);
  expect(errors).toEqual([]);
  await writeFile(info.outputPath('manifest.json'), JSON.stringify({
    base: process.env.GITHUB_SHA ?? 'local-checkout-record-sha-separately',
    browser: browser.version(),
    platform: process.platform, node: process.version,
    viewport: page.viewportSize(), deviceScaleFactor: 1,
    locale: 'vi-VN', timezone: 'Asia/Ho_Chi_Minh',
    fixedTime: '2026-12-03T17:30:00Z',
    fontFiles: fontFiles.sort((a, b) => a.url.localeCompare(b.url))
  }, null, 2));
});
