import { test, expect } from '@playwright/test';

test('Data mode: deep links, history, persistent shell, blocker and reload', async ({page}) => {
  await page.goto('http://127.0.0.1:4175/transactions/recurring');
  await expect(page.getByRole('heading',{name:'Recurring page'})).toBeVisible();
  await page.getByRole('button',{name:'Increment'}).click();
  await page.getByRole('link',{name:'Transactions',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Transactions page'})).toBeVisible();
  await expect(page.getByLabel('Count')).toHaveText('1');
  await page.getByLabel('Draft').fill('synthetic');
  await page.evaluate(()=>history.back());
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button',{name:'Keep editing'}).click();
  await expect(page).toHaveURL(/\/transactions$/);
  await page.getByRole('link',{name:'Home'}).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button',{name:'Discard',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Home page'})).toBeVisible();
  await expect(page.getByLabel('Count')).toHaveText('1');
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Transactions page'})).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading',{name:'Home page'})).toBeVisible();
  await page.goto('http://127.0.0.1:4175/transactions/recurring');
  await page.reload();
  await expect(page.getByRole('heading',{name:'Recurring page'})).toBeVisible();
  await page.goto('http://127.0.0.1:4175/unknown');
  await expect(page.getByRole('heading',{name:'Not found'})).toBeVisible();
});
