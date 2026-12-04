import { test, expect } from '@playwright/test';

async function openCategories(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).filter({ visible: true }).click();
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Danh mục Quản lý/ }).click();
  await expect(page.getByRole('heading', { name: 'Danh mục', exact: true })).toBeVisible();
}
test('DUC-6 AC-01 / DUC-12: Settings entry, default tree and income/expense tabs', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await openCategories(page);
  const tree = page.locator('.mk-category-tree');
  await expect(tree.locator('.mk-category-parent-row')).toHaveCount(10);
  const food = tree.getByRole('button', { name: 'Ăn uống, 3 danh mục con' });
  await expect(food).toHaveAttribute('aria-expanded', 'false');
  await expect(tree.getByText('Bữa ăn', { exact: true })).toBeHidden();
  await food.click();
  await expect(food).toHaveAttribute('aria-expanded', 'true');
  await expect(tree.getByText('Bữa ăn', { exact: true })).toBeVisible();
  await expect(tree.getByText('Đồ uống', { exact: true })).toBeVisible();
  await expect(tree.getByText('Ăn vặt', { exact: true })).toBeVisible();
  await food.click();
  await expect(tree.getByText('Bữa ăn', { exact: true })).toBeHidden();
  const tabs = page.getByRole('group', { name: 'Loại danh mục' });
  await tabs.getByRole('button', { name: 'Thu nhập' }).click();
  await expect(tree.locator('.mk-category-parent-row')).toHaveCount(4);
  await tree.getByRole('button', { name: 'Công việc, 2 danh mục con' }).click();
  await expect(tree.getByText('Lương', { exact: true })).toBeVisible();
  await expect(tree.getByText('Thưởng', { exact: true })).toBeVisible();
  await tabs.getByRole('button', { name: 'Chi tiêu' }).click();
  await expect(tree.locator('.mk-category-parent-row')).toHaveCount(10);
  const archived = page.getByRole('button', { name: 'Danh mục đã lưu trữ (0)' });
  await expect(archived).toHaveAttribute('aria-expanded', 'false');
  await archived.click();
  await expect(page.getByText('Chưa có danh mục đã lưu trữ.')).toBeVisible();
  await archived.click();
  await expect(page.getByText('Chưa có danh mục đã lưu trữ.')).toBeHidden();
  await page.locator('.mk-category-back').click();
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible();
  await page.locator('nav:visible').getByRole('button', { name: 'Tài khoản', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tài khoản', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('DUC-12: category list narrow layout and global Quick Add', async ({ page }) => {
  await openCategories(page);
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const food = page.getByRole('button', { name: 'Ăn uống, 3 danh mục con' });
    if (await food.getAttribute('aria-expanded') === 'false') await food.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const bounds = await food.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).filter({ visible: true }).click();
    const form = page.getByRole('dialog');
    await expect(form).toHaveAccessibleName('Thêm giao dịch');
    await form.getByRole('button', { name: /^Danh mục / }).click();
    await form.getByRole('textbox', { name: 'Tìm danh mục' }).fill('Bữa ăn');
    await expect(form.getByRole('button', { name: 'Bữa ăn', exact: true })).toBeVisible();
    await form.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Danh mục', exact: true })).toBeVisible();
  }
});
