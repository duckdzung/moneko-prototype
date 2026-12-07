import { expect, test } from '@playwright/test';

const exact = name => ({ name, exact: true });
const button = (container, name) => container.getByRole('button', exact(name));
const text = (container, value) => container.getByText(value, { exact: true });
const englishTree = page => page.getByRole('region', exact('Active categories'));
const openEditor = (page, title) => page.getByRole('dialog', exact(title));

async function start(page, testInfo) {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  const changes = [];
  page.on('request', request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/api/v1/ledger/commands') return;
    const body = request.postDataJSON();
    if (body.type === 'category.change') changes.push(body.change);
  });
  await page.goto('/settings');
  return changes;
}

async function openEnglishCategories(page) {
  await button(page, 'English').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const settings = page.getByRole('region', exact('Settings'));
  await expect(settings.getByRole('heading', exact('Manage'))).toBeVisible();
  await button(settings, 'Categories Manage income and expense categories').click();
  await expect(page).toHaveURL(/\/settings\/categories$/);
  await expect(page.getByRole('main')).toHaveAttribute('lang', 'en');
  await expect(englishTree(page)).toBeVisible();
}

async function action(area, name, label) {
  await button(area, `Options for ${name}`).click();
  await area.getByRole('menuitem', exact(label)).click();
}

async function discard(page, trigger, accept) {
  const message = page.waitForEvent('dialog').then(async prompt => {
    const text = prompt.message();
    await (accept ? prompt.accept() : prompt.dismiss());
    return text;
  });
  await trigger();
  expect(await message).toBe('Discard unsaved changes?');
}

test('DUC-34: Settings and category drafts localize without changing names or destructive commands', async ({ page }, testInfo) => {
  const changes = await start(page, testInfo);
  const settings = page.getByRole('region', exact('Cài đặt'));
  await expect(button(settings, 'Danh mục Quản lý danh mục thu nhập và chi tiêu')).toBeVisible();
  await button(settings, 'Danh mục Quản lý danh mục thu nhập và chi tiêu').click();
  const vi = page.getByRole('region', exact('Quản lý danh mục'));
  const foodVi = button(vi, 'Ăn uống 3 danh mục con');
  await expect(foodVi).toBeVisible();
  const foodChildrenId = await foodVi.getAttribute('aria-controls');
  await button(vi, 'Cài đặt').click();

  await openEnglishCategories(page);
  const tree = englishTree(page);
  await expect(button(tree, 'Ăn uống 3 subcategories')).toHaveAttribute('aria-controls', foodChildrenId);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const toolbar = page.getByRole('group', exact('Category actions'));
  const add = button(toolbar, 'Add category');
  await add.click();
  const editor = openEditor(page, 'Add category');
  await expect(editor).toHaveAttribute('lang', 'en');
  await expect(button(editor, 'Close')).toBeFocused();
  const name = editor.getByRole('textbox', exact('Category name'));
  await expect(name).toHaveAttribute('placeholder', 'Enter a category name');
  const create = button(editor, 'Create category');
  await expect(create).toBeDisabled();
  await name.fill('Ăn uống');
  await create.click();
  await expect(editor.getByRole('alert')).toHaveText('A category with this name already exists in this group.');
  await discard(page, () => page.evaluate(() => history.back()), false);
  await expect(page).toHaveURL(/\/settings\/categories$/);
  await expect(name).toHaveValue('Ăn uống');
  await discard(page, () => button(editor, 'Close').click(), false);
  await expect(name).toHaveValue('Ăn uống');
  await discard(page, () => button(editor, 'Close').click(), true);
  await expect(editor).toHaveCount(0);
  await expect(add).toBeFocused();
  expect(changes).toHaveLength(1);

  const customName = 'Mèo & Chó {name}';
  await add.click();
  await name.fill(customName);
  await button(editor.getByRole('group', exact('Icon')), 'Paw print').click();
  await button(editor.getByRole('group', exact('Color')), 'Blue').click();
  await create.click();
  await expect(editor).toHaveCount(0);
  await expect(text(tree, customName)).toBeVisible();
  const createChange = changes[1];
  expect(createChange).toMatchObject({ action: 'save', record: { type: 'expense', parentId: null, value: customName, icon: 'PawPrint', tone: 'blue' } });
  expect(createChange.record.id).toMatch(/^category-/);

  await action(tree, customName, 'Delete');
  const confirm = openEditor(page, 'Delete category');
  await expect(text(confirm, customName)).toBeVisible();
  await expect(confirm.getByText('This permanently deletes the category. It isn’t linked to any data.')).toBeVisible();
  await button(confirm, 'Cancel').click();
  await expect(confirm).toHaveCount(0);
  expect(changes).toHaveLength(2);
  await action(tree, customName, 'Delete');
  await button(confirm, 'Delete').click();
  await expect(confirm).toHaveCount(0);
  await expect(text(tree, customName)).toHaveCount(0);
  expect(changes[2]).toEqual({ action: 'delete', id: createChange.record.id });
});

test('DUC-34: Category reorder, move, archive, and restore retain existing IDs and guards in English', async ({ page }, testInfo) => {
  const changes = await start(page, testInfo);
  await openEnglishCategories(page);
  const tree = englishTree(page);
  const food = button(tree, 'Ăn uống 3 subcategories');
  await food.click();
  await button(page.getByRole('group', exact('Category actions')), 'Reorder').click();
  const handle = button(tree, 'Reorder Bữa ăn');
  await expect(handle).toHaveAccessibleDescription(/Press Space to pick up/);
  await handle.press('Space');
  await expect(tree.getByText(/^Picked up category at position 1 of 3\./)).toBeVisible();
  await handle.press('ArrowDown');
  await expect(text(tree, 'Drop position 2 of 3.')).toBeVisible();
  await handle.press('Escape');
  await expect(text(tree, 'Reordering cancelled.')).toBeVisible();
  expect(changes).toEqual([]);
  await handle.press('Enter');
  await expect(tree.getByRole('menuitem', exact('Move up'))).toBeDisabled();
  await tree.getByRole('menuitem', exact('Move down')).click();
  await expect(page.getByRole('status').filter({ hasText: 'Categories updated.' })).toBeVisible();
  await button(page.getByRole('group', exact('Category actions')), 'Done').click();
  expect(changes).toEqual([{ action: 'reorder', id: 'e011', targetId: 'e012' }]);

  await action(tree, 'Bữa ăn', 'Move');
  const move = openEditor(page, 'Move category');
  await expect(move.getByText(/^Move Bữa ăn to a different parent category\./)).toBeVisible();
  await expect(button(move, 'Confirm move')).toBeDisabled();
  await button(move.getByRole('group', exact('New parent category')), 'Sinh hoạt').click();
  await button(move, 'Confirm move').click();
  await expect(button(tree, 'Sinh hoạt 4 subcategories')).toHaveAttribute('aria-expanded', 'true');
  expect(changes[1]).toEqual({ action: 'move', id: 'e011', parentId: 'e02' });

  await action(tree, 'Bữa ăn', 'Delete');
  const blockedDelete = openEditor(page, 'Delete category');
  await expect(blockedDelete.getByRole('alert')).toHaveText('This category is still linked to data. Archive it instead of deleting it.');
  await expect(button(blockedDelete, 'Delete')).toHaveCount(0);
  await button(blockedDelete, 'Got it').click();

  await action(tree, 'Sinh hoạt', 'Archive');
  const archive = openEditor(page, 'Archive category');
  await expect(archive.getByRole('alert')).toHaveText('Pause the linked items or change their category first: Recurring: Tiền nhà.');
  await button(archive, 'Got it').click();
  expect(changes).toHaveLength(2);

  await action(tree, 'Ăn uống', 'Archive');
  await expect(archive.getByText(/2 active subcategories will also be archived\./)).toBeVisible();
  await button(archive, 'Archive').click();
  await button(page, 'Archived categories (3)').click();
  const archived = page.locator('.mk-category-archive');
  await expect(text(archived, 'Ăn uống / Đồ uống')).toBeVisible();
  await action(archived, 'Đồ uống', 'Restore');
  const restore = openEditor(page, 'Restore category');
  await expect(restore.getByRole('alert')).toHaveText('Restore the parent category first.');
  await button(restore, 'Got it').click();
  await action(archived, 'Ăn uống', 'Restore');
  await button(restore, 'Restore').click();
  await expect(button(tree, 'Ăn uống 2 subcategories')).toBeVisible();
  expect(changes.slice(2)).toEqual([{ action: 'archive', id: 'e01' }, { action: 'restore', id: 'e01' }]);
});
