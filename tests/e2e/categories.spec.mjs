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
  const food = tree.getByRole('button', { name: 'Ăn uống 3 danh mục con' });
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
  await tree.getByRole('button', { name: 'Công việc 2 danh mục con' }).click();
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
    const food = page.getByRole('button', { name: 'Ăn uống 3 danh mục con' });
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

const dialog = page => page.getByRole('dialog');
const nav = (page, name) => page.locator('nav:visible').getByRole('button', { name, exact:true }).click();
async function goCategories(page) {
  await page.getByRole('button',{name:'Cài đặt',exact:true}).filter({visible:true}).first().click();
  await page.getByRole('button',{name:/^Danh mục Quản lý/}).click();
}
async function expand(page,name) {
  const trigger=page.locator('.mk-category-tree').getByRole('button',{name:new RegExp('^'+name+' \\d+ danh mục con$')});
  if(await trigger.getAttribute('aria-expanded')==='false')await trigger.click();
}
async function action(page,name,label,archived=false) {
  const area=page.locator(archived?'.mk-category-archive':'.mk-category-tree');
  await area.getByRole('button',{name:'Tùy chọn '+name,exact:true}).click();
  await area.getByRole('menuitem',{name:label,exact:true}).click();
}
async function confirmAction(page,name,label,archived=false) {
  await action(page,name,label,archived);
  await dialog(page).getByRole('button',{name:label,exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function openArchived(page) {
  const trigger=page.getByRole('button',{name:/Danh mục đã lưu trữ \(/});
  if(await trigger.getAttribute('aria-expanded')==='false')await trigger.click();
}
async function addRoot(page,name) {
  await page.getByRole('button',{name:'Thêm danh mục',exact:true}).click();
  await dialog(page).getByLabel('Tên danh mục').fill(name);
  await dialog(page).getByRole('button',{name:'Tạo danh mục',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function addChild(page,parent,name) {
  await action(page,parent,'Thêm danh mục con');
  await dialog(page).getByLabel('Tên danh mục').fill(name);
  await dialog(page).getByRole('button',{name:'Tạo danh mục',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function quick(page) {
  await page.getByRole('button',{name:'Thêm giao dịch',exact:true}).filter({visible:true}).click();
  await expect(dialog(page)).toHaveAccessibleName('Thêm giao dịch');
}
async function chooseCategory(page,name,label='Danh mục') {
  await dialog(page).getByRole('button',{name:new RegExp('^'+label+' ')}).click();
  await dialog(page).getByRole('textbox',{name:'Tìm danh mục'}).fill(name);
  await dialog(page).getByRole('button',{name,exact:true}).click();
}
async function closeDirty(page) {
  page.once('dialog',d=>d.accept());
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
test('AC-02/03/04/07/09: add parent/child, duplicate, edit, type guard and delete',async({page})=>{
  await openCategories(page);
  await addRoot(page,'QA Group');
  await addChild(page,'QA Group','QA Child');
  await action(page,'QA Group','Thêm danh mục con');
  await dialog(page).getByLabel('Tên danh mục').fill(' qa child ');
  await dialog(page).getByRole('button',{name:'Tạo danh mục'}).click();
  await expect(dialog(page).getByRole('alert')).toContainText('Tên danh mục đã tồn tại');
  await closeDirty(page);
  await action(page,'QA Child','Chỉnh sửa');
  await dialog(page).getByLabel('Tên danh mục').fill('QA Renamed');
  await dialog(page).getByRole('button',{name:'Coffee',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xanh dương',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:'Thu nhập',exact:true})).toBeDisabled();
  await dialog(page).getByRole('button',{name:'Lưu thay đổi'}).click();
  await expect(page.locator('.mk-category-child-list').getByText('QA Renamed',{exact:true})).toBeVisible();
  await action(page,'QA Group','Xóa');
  await expect(dialog(page).getByRole('alert')).toContainText('còn danh mục con');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
  await action(page,'Ăn uống','Chỉnh sửa');
  await expect(dialog(page).getByRole('button',{name:'Thu nhập',exact:true})).toBeDisabled();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await action(page,'QA Group','Chỉnh sửa');
  await dialog(page).getByRole('button',{name:'Thu nhập',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Lưu thay đổi'}).click();
  await expand(page,'QA Group');
  await expect(page.locator('.mk-category-child-list').getByText('QA Renamed',{exact:true})).toBeVisible();
  await confirmAction(page,'QA Renamed','Xóa');
  await confirmAction(page,'QA Group','Xóa');
  await expect(page.locator('.mk-category-tree').getByText('QA Group',{exact:true})).toHaveCount(0);
});

async function dragCategory(page,testInfo,source,target) {
  await source.scrollIntoViewIfNeeded();
  const a=await source.boundingBox(),b=await target.boundingBox();
  const x=a.x+a.width/2,y=a.y+a.height/2,toY=b.y+b.height/2;
  if(testInfo.project.name==='mobile'){
    const session=await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
      for(let i=1;i<=12;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(toY-y)*i/12}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await session.detach();}
  }else{
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+(toY>y?8:-8),{steps:2});
    await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
    await page.mouse.move(x,toY,{steps:12});
    await page.mouse.up();
  }
  await expect(page.locator('.mk-category-dragging')).toHaveCount(0);
  // dnd-kit suppresses click propagation briefly after a drag. Model a separate
  // user gesture after sensor teardown instead of clicking in the mouseup tick.
  await page.waitForTimeout(100);
}
async function reorderMenu(page,name,direction){
  await page.getByRole('button',{name:'Sắp xếp '+name,exact:true}).click();
  await page.getByRole('menuitem',{name:direction,exact:true}).click();
}

test('AC-03/08: sibling ordering, move category and live history path',async({page},testInfo)=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await expand(page,'Ăn uống');
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  await reorderMenu(page,'Đồ uống','Lên trên');
  const childNames=page.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})}).locator('.mk-category-child-list li .mk-category-copy');
  await expect(childNames).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  const group=page.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})});
  const source=group.locator('li').filter({hasText:'Bữa ăn'}).locator('.mk-category-grip');
  const target=group.locator('li').filter({hasText:'Đồ uống'});
  await dragCategory(page,testInfo,source,target);
  await expect(childNames).toHaveText(['Bữa ăn','Đồ uống','Ăn vặt']);
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Danh mục hoạt động',exact:true})).toBeVisible();
  await expect(page.locator('.mk-category-grip')).toHaveCount(0);
  await action(page,'Bữa ăn','Di chuyển');
  await dialog(page).getByRole('button',{name:'Sinh hoạt',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận di chuyển',exact:true}).click();
  await expect(page.getByRole('button',{name:'Ăn uống 2 danh mục con'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Sinh hoạt 4 danh mục con'})).toBeVisible();
  await action(page,'Bữa ăn','Chỉnh sửa');
  await dialog(page).getByLabel('Tên danh mục').fill('QA Bữa ăn');
  await dialog(page).getByRole('button',{name:'Lưu thay đổi'}).click();
  await nav(page,'Tổng quan');
  await page.getByRole('button',{name:/Xem chi tiết QA Bữa ăn /}).click();
  await expect(dialog(page).getByText('Sinh hoạt / QA Bữa ăn',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng chi tiết'}).click();
  await goCategories(page);
  await expand(page,'Sinh hoạt');
  await action(page,'QA Bữa ăn','Xóa');
  await expect(dialog(page).getByRole('alert')).toContainText('dữ liệu tham chiếu');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
});
test('AC-06/05: archive inheritance, retain original in edit, duplicate requires active and restore',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await expand(page,'Ăn uống');
  await confirmAction(page,'Ăn vặt','Lưu trữ');
  await confirmAction(page,'Ăn uống','Lưu trữ');
  await openArchived(page);
  await action(page,'Bữa ăn','Khôi phục',true);
  await expect(dialog(page).getByRole('alert')).toContainText('Khôi phục danh mục cha trước');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
  await nav(page,'Tổng quan');
  await page.getByRole('button',{name:/Xem chi tiết Bữa ăn /}).click();
  await expect(dialog(page).getByText(/Ăn uống \/ Bữa ăn · Đã lưu trữ/)).toBeVisible();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục Ăn uống \/ Bữa ăn Đã lưu trữ/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('button',{name:/Xem chi tiết Bữa ăn /}).click();
  await dialog(page).getByRole('button',{name:'Sao chép',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục Chọn danh mục/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await goCategories(page);
  await openArchived(page);
  await confirmAction(page,'Ăn uống','Khôi phục',true);
  await expand(page,'Ăn uống');
  await expect(page.getByRole('button',{name:'Ăn uống 2 danh mục con'})).toBeVisible();
  await expect(page.locator('.mk-category-archive').getByText('Ăn uống / Ăn vặt',{exact:true})).toBeVisible();
});
test('AC-10: active recurring category blocks archive; pause and restore before resume',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await action(page,'Sinh hoạt','Lưu trữ');
  await expect(dialog(page).getByRole('alert')).toContainText('Định kỳ: Tiền nhà');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  const rule=page.locator('.mk-rule-card').filter({hasText:'Nhà ở'});
  await rule.click();
  await dialog(page).getByRole('button',{name:'Tạm dừng',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await goCategories(page);
  await confirmAction(page,'Sinh hoạt','Lưu trữ');
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await rule.click();
  await expect(dialog(page).getByRole('button',{name:'Tiếp tục',exact:true})).toBeDisabled();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await goCategories(page);
  await openArchived(page);
  await confirmAction(page,'Sinh hoạt','Khôi phục',true);
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await rule.click();
  await expect(dialog(page).getByRole('button',{name:'Tiếp tục',exact:true})).toBeEnabled();
});
test('AC-12: archived default fee requires replacement, cancel does not remember, save does',async({page})=>{
  await openCategories(page);
  await expand(page,'Chi tiêu khác');
  await confirmAction(page,'Phí tài chính','Lưu trữ');
  async function startTransfer(){
    await quick(page);
    await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
    await dialog(page).getByLabel('Số tiền',{exact:true}).fill('100000');
    await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('1000');
  }
  await startTransfer();
  await chooseCategory(page,'Khác','Danh mục phí');
  await closeDirty(page);
  await startTransfer();
  await expect(dialog(page).getByRole('button',{name:/Danh mục phí Chọn danh mục/})).toBeVisible();
  await chooseCategory(page,'Khác','Danh mục phí');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await startTransfer();
  await expect(dialog(page).getByText('Danh mục phí: Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await closeDirty(page);
});

test('AC-05/08/11: direct parent and child transactions, reparent recalculates history without double counting',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await addRoot(page,'QA Expense');
  await addChild(page,'QA Expense','QA Leaf');
  await addRoot(page,'QA Destination');
  for(const [name,amount] of [['QA Expense',10000],['QA Leaf',20000]]){
    await quick(page);
    await dialog(page).getByLabel('Số tiền',{exact:true}).fill(String(amount));
    await chooseCategory(page,name);
    await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
    await expect(dialog(page)).toHaveCount(0);
  }
  await nav(page,'Giao dịch');
  const filter=async(name,expected,count)=>{
    await page.getByRole('button',{name:/^Bộ lọc/}).click();
    await dialog(page).getByRole('button',{name:'Đặt lại',exact:true}).click();
    await chooseCategory(page,name);
    await dialog(page).getByRole('button',{name:'Áp dụng',exact:true}).click();
    await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText(expected.toLocaleString('vi-VN')+' ₫');
    await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(count);
  };
  await filter('QA Expense',30000,2);
  await filter('QA Leaf',20000,1);
  await goCategories(page);
  await expand(page,'QA Expense');
  await action(page,'QA Leaf','Di chuyển');
  await dialog(page).getByRole('button',{name:'QA Destination',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận di chuyển',exact:true}).click();
  await nav(page,'Giao dịch');
  await filter('QA Expense',10000,1);
  await filter('QA Destination',20000,1);
  await goCategories(page);
  await confirmAction(page,'QA Destination','Lưu trữ');
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:/^Bộ lọc/}).click();
  await dialog(page).getByRole('button',{name:'Đặt lại',exact:true}).click();
  await dialog(page).getByRole('button',{name:/^Danh mục /}).click();
  await dialog(page).getByRole('textbox',{name:'Tìm danh mục'}).fill('QA Destination');
  await dialog(page).getByRole('button',{name:'QA Destination Đã lưu trữ',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Áp dụng',exact:true}).click();
  await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText((20000).toLocaleString('vi-VN')+' ₫');
});
test('AC-12: deleted default fee replacement saved via recurring is reused by manual transfer',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await expand(page,'Chi tiêu khác');
  await confirmAction(page,'Phí tài chính','Xóa');
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await page.locator('.mk-recurring-top').getByRole('button',{name:'Thêm',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('10000');
  await dialog(page).getByLabel('Phí chuyển tiền',{exact:true}).fill('100');
  await chooseCategory(page,'Khác','Danh mục phí');
  await dialog(page).getByLabel('Ngày bắt đầu',{exact:true}).fill('2026-12-05');
  await dialog(page).getByRole('button',{name:'Lưu quy tắc'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await quick(page);
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('100');
  await expect(dialog(page).getByText('Danh mục phí: Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await closeDirty(page);
});

test('AC-12: historical archived fee can be retained or changed without duplicating expense',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await quick(page);
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('100000');
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('1000');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await expand(page,'Chi tiêu khác');
  await confirmAction(page,'Phí tài chính','Lưu trữ');
  await nav(page,'Tổng quan');
  const row=page.getByRole('button',{name:/Xem chi tiết Chuyển khoản /});
  await row.click();
  await expect(dialog(page).getByText('Chi tiêu khác / Phí tài chính · Đã lưu trữ',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục phí Chi tiêu khác \/ Phí tài chính Đã lưu trữ/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await row.click();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await chooseCategory(page,'Khác','Danh mục phí');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText((601000).toLocaleString('vi-VN')+' ₫');
  await row.click();
  await expect(dialog(page).getByText('Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng chi tiết'}).click();
  await quick(page);
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('100');
  await expect(dialog(page).getByText('Danh mục phí: Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await closeDirty(page);
});

test('DUC-12: independent category row actions, aligned targets, zero-child add via menu',async({page})=>{
  await openCategories(page);
  const row=page.locator('.mk-category-row-wrap').filter({hasText:'Ăn uống'});
  const toggle=row.getByRole('button',{name:'Ăn uống 3 danh mục con'});
  const overflow=row.getByRole('button',{name:'Tùy chọn Ăn uống'});
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:844});
    const a=await toggle.boundingBox(),b=await overflow.boundingBox();
    expect(a.width).toBeGreaterThanOrEqual(44);
    expect(a.height).toBeGreaterThanOrEqual(44);
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.x-a.x-a.width-4)).toBeLessThanOrEqual(1);
    const disclosure=toggle.locator('.mk-category-disclosure svg');
    expect(await disclosure.getAttribute('width')).toBe('20');
    const icon=await disclosure.boundingBox(),name=await toggle.locator('.mk-category-copy').boundingBox();
    expect(icon.x+icon.width).toBeLessThan(name.x);
    expect(await overflow.locator('svg').getAttribute('width')).toBe('20');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await overflow.click();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(row.getByRole('menuitem',{name:'Thêm danh mục con'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(overflow).toBeFocused();
  await toggle.getByText('Ăn uống',{exact:true}).click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(overflow).toHaveAttribute('aria-expanded','false');
  await addRoot(page,'QA Empty');
  const empty=page.locator('.mk-category-row-wrap').filter({hasText:'QA Empty'});
  await expect(empty.locator('.mk-category-toggle-button')).toHaveCount(0);
  await action(page,'QA Empty','Thêm danh mục con');
  await dialog(page).getByLabel('Tên danh mục').fill('QA First Child');
  await dialog(page).getByRole('button',{name:'Tạo danh mục'}).click();
  await expect(empty.getByRole('button',{name:'QA Empty 1 danh mục con'})).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('.mk-category-child-list').getByText('QA First Child',{exact:true})).toBeVisible();
  await action(page,'QA First Child','Lưu trữ');
  await dialog(page).getByRole('button',{name:'Lưu trữ',exact:true}).click();
  await expect(empty.locator('.mk-category-toggle-button')).toHaveCount(0);
  await action(page,'QA Empty','Thêm danh mục con');
  await expect(dialog(page)).toHaveAccessibleName('Thêm danh mục');
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
});

test('DUC-12: reorder mode shows trailing drag handle and fallback menu, preserves order and exits on tab switch',async({page},testInfo)=>{
  await openCategories(page);
  const tree=page.locator('.mk-category-tree');
  await expect(tree.locator('.mk-category-grip')).toHaveCount(0);
  await expect(tree.locator('.mk-category-reorder-actions')).toHaveCount(0);
  await expand(page,'Ăn uống');
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  await expect(tree.locator('.mk-category-grip').filter({visible:true}).first()).toBeVisible();
  await expect(tree.getByRole('button',{name:/^Tùy chọn /})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Danh mục đã lưu trữ/})).toHaveCount(0);
  const handle=tree.getByRole('button',{name:'Sắp xếp Ăn uống',exact:true});
  await handle.focus();
  await page.keyboard.press('Enter');
  await expect(tree.getByRole('menuitem',{name:'Lên trên',exact:true})).toBeDisabled();
  await tree.getByRole('menuitem',{name:'Xuống dưới',exact:true}).click();
  await expect(tree.getByRole('menu')).toHaveCount(0);
  await expect(tree.locator('.mk-category-parent-row b').first()).toHaveText('Sinh hoạt');
  await reorderMenu(page,'Đồ uống','Lên trên');
  const food=tree.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})});
  await expect(food.locator('.mk-category-child-list .mk-category-copy')).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await dragCategory(page,testInfo,handle,tree.locator('.mk-category-row-wrap').filter({hasText:'Sinh hoạt'}));
  await expect(tree.locator('.mk-category-parent-row b').first()).toHaveText('Ăn uống');
  await page.setViewportSize({width:320,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(tree.locator('.mk-category-grip')).toHaveCount(0);
  await expect(tree.getByRole('button',{name:'Tùy chọn Ăn uống'})).toBeVisible();
  await expect(food.locator('.mk-category-child-list .mk-category-copy')).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  await page.getByRole('group',{name:'Loại danh mục'}).getByRole('button',{name:'Thu nhập'}).click();
  await expect(tree.locator('.mk-category-grip')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Sắp xếp',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Xong',exact:true})).toHaveCount(0);
});

test('DUC-12: compact category toolbar groups Add and Reorder, responsive label, mode heading',async({page})=>{
  await openCategories(page);
  const heading=page.locator('.mk-category-list-heading');
  const toolbar=heading.getByRole('group',{name:'Thao tác danh mục'});
  const sort=toolbar.getByRole('button',{name:'Sắp xếp',exact:true});
  const add=toolbar.getByRole('button',{name:'Thêm danh mục',exact:true});
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:844});
    await expect(heading.getByRole('heading',{name:'Danh mục hoạt động',exact:true})).toBeVisible();
    const a=await sort.boundingBox(),b=await add.boundingBox(),h=await heading.boundingBox();
    for(const rect of [a,b]){
      expect(rect.width).toBeGreaterThanOrEqual(44);
      expect(rect.height).toBeGreaterThanOrEqual(44);
      expect(rect.x).toBeGreaterThanOrEqual(h.x-1);
      expect(rect.x+rect.width).toBeLessThanOrEqual(h.x+h.width+1);
    }
    expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.x-a.x-a.width-8)).toBeLessThanOrEqual(1);
    expect(await sort.locator('svg').getAttribute('width')).toBe('20');
    await expect(sort).toHaveAttribute('title','Sắp xếp');
    if(width<768){
      await expect(sort.locator('.mk-category-reorder-label')).toBeHidden();
      expect(Math.abs(a.width-44)).toBeLessThanOrEqual(1);
    }else await expect(sort.locator('.mk-category-reorder-label')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await sort.focus();
  await page.keyboard.press('Enter');
  await expect(heading.getByRole('heading',{name:'Sắp xếp danh mục',exact:true})).toBeVisible();
  await expect(add).toHaveCount(0);
  await expect(sort).toHaveCount(0);
  await expect(page.getByText('Giữ và kéo biểu tượng để sắp xếp. Nhấn biểu tượng để xem thao tác lên/xuống.',{exact:true})).toBeVisible();
  await toolbar.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(heading.getByRole('heading',{name:'Danh mục hoạt động',exact:true})).toBeVisible();
  await expect(sort).toBeVisible();
  await add.click();
  await expect(dialog(page)).toHaveAccessibleName('Thêm danh mục');
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
});

test('DUC-12: dnd keyboard pickup/drop and Escape cancellation stay within siblings',async({page})=>{
  await openCategories(page);
  await expand(page,'Ăn uống');
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  const tree=page.locator('.mk-category-tree');
  const food=tree.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})});
  const names=food.locator('.mk-category-child-list .mk-category-copy');
  const meal=food.getByRole('button',{name:'Sắp xếp Bữa ăn',exact:true});
  await expect(meal).toHaveAttribute('aria-haspopup','menu');
  const a=await meal.boundingBox(),row=await food.locator('li').filter({hasText:'Bữa ăn'}).boundingBox();
  expect(a.width).toBeGreaterThanOrEqual(44);
  expect(a.height).toBeGreaterThanOrEqual(44);
  expect(a.x+a.width).toBeGreaterThan(row.x+row.width-12);
  await meal.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(food.locator('li').filter({hasText:'Đồ uống'})).toHaveClass(/mk-category-drop-target/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.mk-category-dragging')).toHaveCount(0);
  await expect(names).toHaveText(['Bữa ăn','Đồ uống','Ăn vặt']);
  await meal.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(food.locator('li').filter({hasText:'Đồ uống'})).toHaveClass(/mk-category-drop-target/);
  await page.keyboard.press('Space');
  await expect(names).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await expect(tree.getByRole('menu')).toHaveCount(0);
  await expect(meal).toBeFocused();
  const root=tree.getByRole('button',{name:'Sắp xếp Ăn uống',exact:true});
  await root.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowUp'); // First sibling: cannot move out of the root list.
  await expect(tree.locator('.mk-category-drop-target')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(tree.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Sinh hoạt 3 danh mục con'})})).toHaveClass(/mk-category-drop-target/);
  await page.keyboard.press('Space');
  await expect(tree.locator('.mk-category-parent-row b').first()).toHaveText('Sinh hoạt');
  await expect(names).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(names).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
});
)});
  if(await trigger.getAttribute('aria-expanded')==='false')await trigger.click();
}
async function action(page,name,label,archived=false) {
  const area=page.locator(archived?'.mk-category-archive':'.mk-category-tree');
  await area.getByRole('button',{name:'Tùy chọn '+name,exact:true}).click();
  await area.getByRole('menuitem',{name:label,exact:true}).click();
}
async function confirmAction(page,name,label,archived=false) {
  await action(page,name,label,archived);
  await dialog(page).getByRole('button',{name:label,exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function openArchived(page) {
  const trigger=page.getByRole('button',{name:/Danh mục đã lưu trữ \(/});
  if(await trigger.getAttribute('aria-expanded')==='false')await trigger.click();
}
async function addRoot(page,name) {
  await page.getByRole('button',{name:'Thêm danh mục',exact:true}).click();
  await dialog(page).getByLabel('Tên danh mục').fill(name);
  await dialog(page).getByRole('button',{name:'Tạo danh mục',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function addChild(page,parent,name) {
  await action(page,parent,'Thêm danh mục con');
  await dialog(page).getByLabel('Tên danh mục').fill(name);
  await dialog(page).getByRole('button',{name:'Tạo danh mục',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
async function quick(page) {
  await page.getByRole('button',{name:'Thêm giao dịch',exact:true}).filter({visible:true}).click();
  await expect(dialog(page)).toHaveAccessibleName('Thêm giao dịch');
}
async function chooseCategory(page,name,label='Danh mục') {
  await dialog(page).getByRole('button',{name:new RegExp('^'+label+' ')}).click();
  await dialog(page).getByRole('textbox',{name:'Tìm danh mục'}).fill(name);
  await dialog(page).getByRole('button',{name,exact:true}).click();
}
async function closeDirty(page) {
  page.once('dialog',d=>d.accept());
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(dialog(page)).toHaveCount(0);
}
test('AC-02/03/04/07/09: add parent/child, duplicate, edit, type guard and delete',async({page})=>{
  await openCategories(page);
  await addRoot(page,'QA Group');
  await addChild(page,'QA Group','QA Child');
  await action(page,'QA Group','Thêm danh mục con');
  await dialog(page).getByLabel('Tên danh mục').fill(' qa child ');
  await dialog(page).getByRole('button',{name:'Tạo danh mục'}).click();
  await expect(dialog(page).getByRole('alert')).toContainText('Tên danh mục đã tồn tại');
  await closeDirty(page);
  await action(page,'QA Child','Chỉnh sửa');
  await dialog(page).getByLabel('Tên danh mục').fill('QA Renamed');
  await dialog(page).getByRole('button',{name:'Coffee',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xanh dương',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:'Thu nhập',exact:true})).toBeDisabled();
  await dialog(page).getByRole('button',{name:'Lưu thay đổi'}).click();
  await expect(page.locator('.mk-category-child-list').getByText('QA Renamed',{exact:true})).toBeVisible();
  await action(page,'QA Group','Xóa');
  await expect(dialog(page).getByRole('alert')).toContainText('còn danh mục con');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
  await action(page,'Ăn uống','Chỉnh sửa');
  await expect(dialog(page).getByRole('button',{name:'Thu nhập',exact:true})).toBeDisabled();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await action(page,'QA Group','Chỉnh sửa');
  await dialog(page).getByRole('button',{name:'Thu nhập',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Lưu thay đổi'}).click();
  await expand(page,'QA Group');
  await expect(page.locator('.mk-category-child-list').getByText('QA Renamed',{exact:true})).toBeVisible();
  await confirmAction(page,'QA Renamed','Xóa');
  await confirmAction(page,'QA Group','Xóa');
  await expect(page.locator('.mk-category-tree').getByText('QA Group',{exact:true})).toHaveCount(0);
});

async function dragCategory(page,testInfo,source,target) {
  await source.scrollIntoViewIfNeeded();
  const a=await source.boundingBox(),b=await target.boundingBox();
  const x=a.x+a.width/2,y=a.y+a.height/2,toY=b.y+b.height/2;
  if(testInfo.project.name==='mobile'){
    const session=await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
      for(let i=1;i<=12;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(toY-y)*i/12}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await session.detach();}
  }else{
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+(toY>y?8:-8),{steps:2});
    await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
    await page.mouse.move(x,toY,{steps:12});
    await page.mouse.up();
  }
  await expect(page.locator('.mk-category-dragging')).toHaveCount(0);
  // dnd-kit suppresses click propagation briefly after a drag. Model a separate
  // user gesture after sensor teardown instead of clicking in the mouseup tick.
  await page.waitForTimeout(100);
}
async function reorderMenu(page,name,direction){
  await page.getByRole('button',{name:'Sắp xếp '+name,exact:true}).click();
  await page.getByRole('menuitem',{name:direction,exact:true}).click();
}

test('AC-03/08: sibling ordering, move category and live history path',async({page},testInfo)=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await expand(page,'Ăn uống');
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  await reorderMenu(page,'Đồ uống','Lên trên');
  const childNames=page.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})}).locator('.mk-category-child-list li .mk-category-copy');
  await expect(childNames).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  const group=page.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})});
  const source=group.locator('li').filter({hasText:'Bữa ăn'}).locator('.mk-category-grip');
  const target=group.locator('li').filter({hasText:'Đồ uống'});
  await dragCategory(page,testInfo,source,target);
  await expect(childNames).toHaveText(['Bữa ăn','Đồ uống','Ăn vặt']);
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Danh mục hoạt động',exact:true})).toBeVisible();
  await expect(page.locator('.mk-category-grip')).toHaveCount(0);
  await action(page,'Bữa ăn','Di chuyển');
  await dialog(page).getByRole('button',{name:'Sinh hoạt',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận di chuyển',exact:true}).click();
  await expect(page.getByRole('button',{name:'Ăn uống 2 danh mục con'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Sinh hoạt 4 danh mục con'})).toBeVisible();
  await action(page,'Bữa ăn','Chỉnh sửa');
  await dialog(page).getByLabel('Tên danh mục').fill('QA Bữa ăn');
  await dialog(page).getByRole('button',{name:'Lưu thay đổi'}).click();
  await nav(page,'Tổng quan');
  await page.getByRole('button',{name:/Xem chi tiết QA Bữa ăn /}).click();
  await expect(dialog(page).getByText('Sinh hoạt / QA Bữa ăn',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng chi tiết'}).click();
  await goCategories(page);
  await expand(page,'Sinh hoạt');
  await action(page,'QA Bữa ăn','Xóa');
  await expect(dialog(page).getByRole('alert')).toContainText('dữ liệu tham chiếu');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
});
test('AC-06/05: archive inheritance, retain original in edit, duplicate requires active and restore',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await expand(page,'Ăn uống');
  await confirmAction(page,'Ăn vặt','Lưu trữ');
  await confirmAction(page,'Ăn uống','Lưu trữ');
  await openArchived(page);
  await action(page,'Bữa ăn','Khôi phục',true);
  await expect(dialog(page).getByRole('alert')).toContainText('Khôi phục danh mục cha trước');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
  await nav(page,'Tổng quan');
  await page.getByRole('button',{name:/Xem chi tiết Bữa ăn /}).click();
  await expect(dialog(page).getByText(/Ăn uống \/ Bữa ăn · Đã lưu trữ/)).toBeVisible();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục Ăn uống \/ Bữa ăn Đã lưu trữ/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('button',{name:/Xem chi tiết Bữa ăn /}).click();
  await dialog(page).getByRole('button',{name:'Sao chép',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục Chọn danh mục/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await goCategories(page);
  await openArchived(page);
  await confirmAction(page,'Ăn uống','Khôi phục',true);
  await expand(page,'Ăn uống');
  await expect(page.getByRole('button',{name:'Ăn uống 2 danh mục con'})).toBeVisible();
  await expect(page.locator('.mk-category-archive').getByText('Ăn uống / Ăn vặt',{exact:true})).toBeVisible();
});
test('AC-10: active recurring category blocks archive; pause and restore before resume',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await action(page,'Sinh hoạt','Lưu trữ');
  await expect(dialog(page).getByRole('alert')).toContainText('Định kỳ: Tiền nhà');
  await dialog(page).getByRole('button',{name:'Đã hiểu'}).click();
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  const rule=page.locator('.mk-rule-card').filter({hasText:'Nhà ở'});
  await rule.click();
  await dialog(page).getByRole('button',{name:'Tạm dừng',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await goCategories(page);
  await confirmAction(page,'Sinh hoạt','Lưu trữ');
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await rule.click();
  await expect(dialog(page).getByRole('button',{name:'Tiếp tục',exact:true})).toBeDisabled();
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
  await goCategories(page);
  await openArchived(page);
  await confirmAction(page,'Sinh hoạt','Khôi phục',true);
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await rule.click();
  await expect(dialog(page).getByRole('button',{name:'Tiếp tục',exact:true})).toBeEnabled();
});
test('AC-12: archived default fee requires replacement, cancel does not remember, save does',async({page})=>{
  await openCategories(page);
  await expand(page,'Chi tiêu khác');
  await confirmAction(page,'Phí tài chính','Lưu trữ');
  async function startTransfer(){
    await quick(page);
    await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
    await dialog(page).getByLabel('Số tiền',{exact:true}).fill('100000');
    await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('1000');
  }
  await startTransfer();
  await chooseCategory(page,'Khác','Danh mục phí');
  await closeDirty(page);
  await startTransfer();
  await expect(dialog(page).getByRole('button',{name:/Danh mục phí Chọn danh mục/})).toBeVisible();
  await chooseCategory(page,'Khác','Danh mục phí');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await startTransfer();
  await expect(dialog(page).getByText('Danh mục phí: Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await closeDirty(page);
});

test('AC-05/08/11: direct parent and child transactions, reparent recalculates history without double counting',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await addRoot(page,'QA Expense');
  await addChild(page,'QA Expense','QA Leaf');
  await addRoot(page,'QA Destination');
  for(const [name,amount] of [['QA Expense',10000],['QA Leaf',20000]]){
    await quick(page);
    await dialog(page).getByLabel('Số tiền',{exact:true}).fill(String(amount));
    await chooseCategory(page,name);
    await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
    await expect(dialog(page)).toHaveCount(0);
  }
  await nav(page,'Giao dịch');
  const filter=async(name,expected,count)=>{
    await page.getByRole('button',{name:/^Bộ lọc/}).click();
    await dialog(page).getByRole('button',{name:'Đặt lại',exact:true}).click();
    await chooseCategory(page,name);
    await dialog(page).getByRole('button',{name:'Áp dụng',exact:true}).click();
    await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText(expected.toLocaleString('vi-VN')+' ₫');
    await expect(page.locator('.mk-history-scroll .mk-history-row')).toHaveCount(count);
  };
  await filter('QA Expense',30000,2);
  await filter('QA Leaf',20000,1);
  await goCategories(page);
  await expand(page,'QA Expense');
  await action(page,'QA Leaf','Di chuyển');
  await dialog(page).getByRole('button',{name:'QA Destination',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Xác nhận di chuyển',exact:true}).click();
  await nav(page,'Giao dịch');
  await filter('QA Expense',10000,1);
  await filter('QA Destination',20000,1);
  await goCategories(page);
  await confirmAction(page,'QA Destination','Lưu trữ');
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:/^Bộ lọc/}).click();
  await dialog(page).getByRole('button',{name:'Đặt lại',exact:true}).click();
  await dialog(page).getByRole('button',{name:/^Danh mục /}).click();
  await dialog(page).getByRole('textbox',{name:'Tìm danh mục'}).fill('QA Destination');
  await dialog(page).getByRole('button',{name:'QA Destination Đã lưu trữ',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Áp dụng',exact:true}).click();
  await expect(page.locator('.mk-history-totals strong').nth(1)).toHaveText((20000).toLocaleString('vi-VN')+' ₫');
});
test('AC-12: deleted default fee replacement saved via recurring is reused by manual transfer',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await expand(page,'Chi tiêu khác');
  await confirmAction(page,'Phí tài chính','Xóa');
  await nav(page,'Giao dịch');
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await page.locator('.mk-recurring-top').getByRole('button',{name:'Thêm',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('10000');
  await dialog(page).getByLabel('Phí chuyển tiền',{exact:true}).fill('100');
  await chooseCategory(page,'Khác','Danh mục phí');
  await dialog(page).getByLabel('Ngày bắt đầu',{exact:true}).fill('2026-12-05');
  await dialog(page).getByRole('button',{name:'Lưu quy tắc'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await quick(page);
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('100');
  await expect(dialog(page).getByText('Danh mục phí: Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await closeDirty(page);
});

test('AC-12: historical archived fee can be retained or changed without duplicating expense',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  await openCategories(page);
  await quick(page);
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Số tiền',{exact:true}).fill('100000');
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('1000');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await expand(page,'Chi tiêu khác');
  await confirmAction(page,'Phí tài chính','Lưu trữ');
  await nav(page,'Tổng quan');
  const row=page.getByRole('button',{name:/Xem chi tiết Chuyển khoản /});
  await row.click();
  await expect(dialog(page).getByText('Chi tiêu khác / Phí tài chính · Đã lưu trữ',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await expect(dialog(page).getByRole('button',{name:/Danh mục phí Chi tiêu khác \/ Phí tài chính Đã lưu trữ/})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await row.click();
  await dialog(page).getByRole('button',{name:'Chỉnh sửa',exact:true}).click();
  await chooseCategory(page,'Khác','Danh mục phí');
  await dialog(page).getByRole('button',{name:'Lưu giao dịch'}).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.mk-metric strong').nth(1)).toHaveText((601000).toLocaleString('vi-VN')+' ₫');
  await row.click();
  await expect(dialog(page).getByText('Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await dialog(page).getByRole('button',{name:'Đóng chi tiết'}).click();
  await quick(page);
  await dialog(page).getByRole('button',{name:'Chuyển khoản',exact:true}).click();
  await dialog(page).getByLabel('Phí chuyển tiền (không bắt buộc)').fill('100');
  await expect(dialog(page).getByText('Danh mục phí: Chi tiêu khác / Khác',{exact:true})).toBeVisible();
  await closeDirty(page);
});

test('DUC-12: independent category row actions, aligned targets, zero-child add via menu',async({page})=>{
  await openCategories(page);
  const row=page.locator('.mk-category-row-wrap').filter({hasText:'Ăn uống'});
  const toggle=row.getByRole('button',{name:'Ăn uống 3 danh mục con'});
  const overflow=row.getByRole('button',{name:'Tùy chọn Ăn uống'});
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:844});
    const a=await toggle.boundingBox(),b=await overflow.boundingBox();
    expect(a.width).toBeGreaterThanOrEqual(44);
    expect(a.height).toBeGreaterThanOrEqual(44);
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.x-a.x-a.width-4)).toBeLessThanOrEqual(1);
    const disclosure=toggle.locator('.mk-category-disclosure svg');
    expect(await disclosure.getAttribute('width')).toBe('20');
    const icon=await disclosure.boundingBox(),name=await toggle.locator('.mk-category-copy').boundingBox();
    expect(icon.x+icon.width).toBeLessThan(name.x);
    expect(await overflow.locator('svg').getAttribute('width')).toBe('20');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await overflow.click();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(row.getByRole('menuitem',{name:'Thêm danh mục con'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(overflow).toBeFocused();
  await toggle.getByText('Ăn uống',{exact:true}).click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(overflow).toHaveAttribute('aria-expanded','false');
  await addRoot(page,'QA Empty');
  const empty=page.locator('.mk-category-row-wrap').filter({hasText:'QA Empty'});
  await expect(empty.locator('.mk-category-toggle-button')).toHaveCount(0);
  await action(page,'QA Empty','Thêm danh mục con');
  await dialog(page).getByLabel('Tên danh mục').fill('QA First Child');
  await dialog(page).getByRole('button',{name:'Tạo danh mục'}).click();
  await expect(empty.getByRole('button',{name:'QA Empty 1 danh mục con'})).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('.mk-category-child-list').getByText('QA First Child',{exact:true})).toBeVisible();
  await action(page,'QA First Child','Lưu trữ');
  await dialog(page).getByRole('button',{name:'Lưu trữ',exact:true}).click();
  await expect(empty.locator('.mk-category-toggle-button')).toHaveCount(0);
  await action(page,'QA Empty','Thêm danh mục con');
  await expect(dialog(page)).toHaveAccessibleName('Thêm danh mục');
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
});

test('DUC-12: reorder mode shows trailing drag handle and fallback menu, preserves order and exits on tab switch',async({page},testInfo)=>{
  await openCategories(page);
  const tree=page.locator('.mk-category-tree');
  await expect(tree.locator('.mk-category-grip')).toHaveCount(0);
  await expect(tree.locator('.mk-category-reorder-actions')).toHaveCount(0);
  await expand(page,'Ăn uống');
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  await expect(tree.locator('.mk-category-grip').filter({visible:true}).first()).toBeVisible();
  await expect(tree.getByRole('button',{name:/^Tùy chọn /})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Danh mục đã lưu trữ/})).toHaveCount(0);
  const handle=tree.getByRole('button',{name:'Sắp xếp Ăn uống',exact:true});
  await handle.focus();
  await page.keyboard.press('Enter');
  await expect(tree.getByRole('menuitem',{name:'Lên trên',exact:true})).toBeDisabled();
  await tree.getByRole('menuitem',{name:'Xuống dưới',exact:true}).click();
  await expect(tree.getByRole('menu')).toHaveCount(0);
  await expect(tree.locator('.mk-category-parent-row b').first()).toHaveText('Sinh hoạt');
  await reorderMenu(page,'Đồ uống','Lên trên');
  const food=tree.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})});
  await expect(food.locator('.mk-category-child-list .mk-category-copy')).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await dragCategory(page,testInfo,handle,tree.locator('.mk-category-row-wrap').filter({hasText:'Sinh hoạt'}));
  await expect(tree.locator('.mk-category-parent-row b').first()).toHaveText('Ăn uống');
  await page.setViewportSize({width:320,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(tree.locator('.mk-category-grip')).toHaveCount(0);
  await expect(tree.getByRole('button',{name:'Tùy chọn Ăn uống'})).toBeVisible();
  await expect(food.locator('.mk-category-child-list .mk-category-copy')).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  await page.getByRole('group',{name:'Loại danh mục'}).getByRole('button',{name:'Thu nhập'}).click();
  await expect(tree.locator('.mk-category-grip')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Sắp xếp',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Xong',exact:true})).toHaveCount(0);
});

test('DUC-12: compact category toolbar groups Add and Reorder, responsive label, mode heading',async({page})=>{
  await openCategories(page);
  const heading=page.locator('.mk-category-list-heading');
  const toolbar=heading.getByRole('group',{name:'Thao tác danh mục'});
  const sort=toolbar.getByRole('button',{name:'Sắp xếp',exact:true});
  const add=toolbar.getByRole('button',{name:'Thêm danh mục',exact:true});
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:844});
    await expect(heading.getByRole('heading',{name:'Danh mục hoạt động',exact:true})).toBeVisible();
    const a=await sort.boundingBox(),b=await add.boundingBox(),h=await heading.boundingBox();
    for(const rect of [a,b]){
      expect(rect.width).toBeGreaterThanOrEqual(44);
      expect(rect.height).toBeGreaterThanOrEqual(44);
      expect(rect.x).toBeGreaterThanOrEqual(h.x-1);
      expect(rect.x+rect.width).toBeLessThanOrEqual(h.x+h.width+1);
    }
    expect(Math.abs(a.y+a.height/2-b.y-b.height/2)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.x-a.x-a.width-8)).toBeLessThanOrEqual(1);
    expect(await sort.locator('svg').getAttribute('width')).toBe('20');
    await expect(sort).toHaveAttribute('title','Sắp xếp');
    if(width<768){
      await expect(sort.locator('.mk-category-reorder-label')).toBeHidden();
      expect(Math.abs(a.width-44)).toBeLessThanOrEqual(1);
    }else await expect(sort.locator('.mk-category-reorder-label')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await sort.focus();
  await page.keyboard.press('Enter');
  await expect(heading.getByRole('heading',{name:'Sắp xếp danh mục',exact:true})).toBeVisible();
  await expect(add).toHaveCount(0);
  await expect(sort).toHaveCount(0);
  await expect(page.getByText('Giữ và kéo biểu tượng để sắp xếp. Nhấn biểu tượng để xem thao tác lên/xuống.',{exact:true})).toBeVisible();
  await toolbar.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(heading.getByRole('heading',{name:'Danh mục hoạt động',exact:true})).toBeVisible();
  await expect(sort).toBeVisible();
  await add.click();
  await expect(dialog(page)).toHaveAccessibleName('Thêm danh mục');
  await dialog(page).getByRole('button',{name:'Đóng',exact:true}).click();
});

test('DUC-12: dnd keyboard pickup/drop and Escape cancellation stay within siblings',async({page})=>{
  await openCategories(page);
  await expand(page,'Ăn uống');
  await page.getByRole('button',{name:'Sắp xếp',exact:true}).click();
  const tree=page.locator('.mk-category-tree');
  const food=tree.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Ăn uống 3 danh mục con'})});
  const names=food.locator('.mk-category-child-list .mk-category-copy');
  const meal=food.getByRole('button',{name:'Sắp xếp Bữa ăn',exact:true});
  await expect(meal).toHaveAttribute('aria-haspopup','menu');
  const a=await meal.boundingBox(),row=await food.locator('li').filter({hasText:'Bữa ăn'}).boundingBox();
  expect(a.width).toBeGreaterThanOrEqual(44);
  expect(a.height).toBeGreaterThanOrEqual(44);
  expect(a.x+a.width).toBeGreaterThan(row.x+row.width-12);
  await meal.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(food.locator('li').filter({hasText:'Đồ uống'})).toHaveClass(/mk-category-drop-target/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.mk-category-dragging')).toHaveCount(0);
  await expect(names).toHaveText(['Bữa ăn','Đồ uống','Ăn vặt']);
  await meal.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.mk-category-dragging')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(food.locator('li').filter({hasText:'Đồ uống'})).toHaveClass(/mk-category-drop-target/);
  await page.keyboard.press('Space');
  await expect(names).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await expect(tree.getByRole('menu')).toHaveCount(0);
  await expect(meal).toBeFocused();
  const root=tree.getByRole('button',{name:'Sắp xếp Ăn uống',exact:true});
  await root.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowUp'); // First sibling: cannot move out of the root list.
  await expect(tree.locator('.mk-category-drop-target')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(tree.locator('.mk-category-group').filter({has:page.getByRole('button',{name:'Sinh hoạt 3 danh mục con'})})).toHaveClass(/mk-category-drop-target/);
  await page.keyboard.press('Space');
  await expect(tree.locator('.mk-category-parent-row b').first()).toHaveText('Sinh hoạt');
  await expect(names).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  await expect(names).toHaveText(['Đồ uống','Bữa ăn','Ăn vặt']);
});
