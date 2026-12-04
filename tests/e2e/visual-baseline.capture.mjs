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
