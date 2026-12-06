import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

test('DUC-23 rendered accessibility evidence across seed screens and dialogs',async({page,browser},info)=>{
  if(!process.env.AXE_SCRIPT)throw Error('Provide isolated audited axe-core script path');
  const axePath=process.env.AXE_SCRIPT;
  const sha256=createHash('sha256').update(await readFile(axePath)).digest('hex');
  const states=[];
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-03T17:30:00Z'));
  await page.goto('/?shouldSkipAnimations=true');
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  await page.addScriptTag({path:axePath});
  const nav=name=>page.locator('nav:visible').getByRole('button',{name,exact:true}).click();
  const heading=name=>page.getByRole('heading',{name,exact:true});
  const scan=async(name)=>{
    await page.evaluate(()=>document.fonts.ready);
    const result=await page.evaluate(async()=>{
      const axe=window.axe;
      const audit=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      const visible=element=>{
        const box=element.getBoundingClientRect(),style=getComputedStyle(element);
        return box.width>0&&box.height>0&&style.visibility!=='hidden'&&style.display!=='none';
      };
      const controls=[...document.querySelectorAll('button,input,textarea,select,a[href],[role=button],[role=combobox]')].filter(e=>visible(e)&&!e.matches(':disabled,[aria-disabled=true]'));
      const small=controls.flatMap(e=>{
        const box=e.getBoundingClientRect();
        // A native checkbox may use its associated wrapping label as the actual hit area.
        const label=e.matches('input[type=checkbox],input[type=radio]')?Array.from(e.labels??[]).find(visible):undefined;
        const b=label?.getBoundingClientRect()??box;
        return b.width<44||b.height<44?[{tag:e.tagName,role:e.getAttribute('role'),label:e.getAttribute('aria-label')||e.textContent.trim().slice(0,100)||e.getAttribute('placeholder'),width:b.width,height:b.height}]:[];
      });
      return {axeVersion:audit.testEngine.version,violations:audit.violations.map(({id,impact,description,helpUrl,nodes})=>({id,impact,description,helpUrl,nodes:nodes.map(({target,html,failureSummary})=>({target,html,failureSummary}))})),incomplete:audit.incomplete.map(({id,impact,nodes})=>({id,impact,nodes:nodes.map(({target,failureSummary})=>({target,failureSummary}))})),passes:audit.passes.map(x=>x.id),viewport:{width:innerWidth,height:innerHeight},horizontalOverflow:document.documentElement.scrollWidth>innerWidth,smallTargets:small,activeElement:document.activeElement?.getAttribute('aria-label')||document.activeElement?.tagName,lang:document.documentElement.lang,title:document.title};
    });
    states.push({name,...result});
    expect(result.horizontalOverflow,name+' document overflow').toBe(false);
    await page.screenshot({path:info.outputPath(name+'.png'),animations:'disabled',caret:'hide'});
  };
  try{
    await scan('overview');
    await nav('Tài khoản');await expect(heading('Tài khoản')).toBeVisible();await scan('accounts');
    await page.getByRole('button',{name:'Thêm tài khoản',exact:true}).click();
    await expect(page.getByRole('dialog',{name:'Thêm tài khoản'})).toBeVisible();await scan('account-form');
    await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    await nav('Giao dịch');await expect(page.getByRole('textbox',{name:'Tìm ghi chú'})).toBeVisible();await scan('transactions');
    const add=page.getByRole('button',{name:'Thêm giao dịch',exact:true}).filter({visible:true}).first();
    await add.click();const dialog=page.getByRole('dialog',{name:'Thêm giao dịch'});await expect(dialog).toBeVisible();
    await scan('quick-add');
    await dialog.getByRole('button',{name:/^Danh mục /}).click();await expect(dialog.getByRole('textbox',{name:'Tìm danh mục'})).toBeVisible();await scan('category-picker');
    await page.keyboard.press('Escape');await dialog.getByRole('button',{name:'Đóng',exact:true}).click();await expect(dialog).toHaveCount(0);
    await page.getByRole('button',{name:'Định kỳ',exact:true}).click();await expect(heading('Giao dịch định kỳ')).toBeVisible();await scan('recurring');
    await page.getByRole('button',{name:'Cài đặt',exact:true}).filter({visible:true}).click();await page.getByRole('button',{name:/^Danh mục Quản lý/}).click();await expect(heading('Danh mục')).toBeVisible();await scan('categories');
    await nav('Phân tích');await expect(heading('Ngân sách')).toBeVisible();await scan('budgets-empty');
    await page.getByRole('button',{name:'Thêm ngân sách',exact:true}).click();
    const budgetForm=page.getByRole('dialog',{name:'Thêm ngân sách'});await expect(budgetForm).toBeVisible();
    await budgetForm.getByLabel('Tên ngân sách',{exact:true}).fill('Ăn uống');
    await budgetForm.getByLabel('Hạn mức (VND)',{exact:true}).fill('150000');
    await budgetForm.getByRole('radio',{name:'Chọn danh mục',exact:true}).check();
    await budgetForm.getByRole('checkbox',{name:'Ăn uống',exact:true}).check();
    await scan('budget-form');
    await budgetForm.getByRole('button',{name:'Lưu ngân sách'}).click();await expect(budgetForm).toHaveCount(0);
    await expect(page.getByRole('progressbar',{name:'Ăn uống'})).toBeVisible();await scan('budgets-active');
    await page.locator('[data-budget-id]').getByRole('button',{name:/Chi tiết/}).click();
    await expect(page.getByRole('dialog',{name:'Chi tiết ngân sách: Ăn uống'})).toBeVisible();await scan('budget-detail');
    await page.getByRole('dialog').getByRole('button',{name:'Chỉnh sửa ngân sách'}).click();
    await page.getByRole('dialog').getByLabel('Chu kỳ',{exact:true}).selectOption('custom');
    await scan('budget-edit-custom');
    page.once('dialog',d=>d.accept());await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    await page.getByRole('group',{name:'Phân tích',exact:true}).getByRole('button',{name:'Báo cáo',exact:true}).click();
    await expect(heading('Báo cáo')).toBeVisible();await scan('reports-default');
    const reportsFilter=page.getByRole('region',{name:'Bộ lọc báo cáo'});
    await reportsFilter.getByRole('radio',{name:'Chọn tài khoản',exact:true}).check();
    await reportsFilter.getByRole('checkbox',{name:'Tiền mặt',exact:true}).check();
    await reportsFilter.getByLabel('Thời gian',{exact:true}).selectOption('custom');
    await reportsFilter.getByLabel('Từ ngày',{exact:true}).fill('2026-12-01');
    await reportsFilter.getByLabel('Đến ngày',{exact:true}).fill('2026-12-07');
    await scan('reports-filter');
    await page.getByRole('region',{name:'Cơ cấu danh mục',exact:true}).getByRole('button',{name:/Ăn uống.*130\.000 ₫/}).click();
    await scan('reports-category');
    await page.getByRole('region',{name:'Cơ cấu danh mục',exact:true}).getByRole('button',{name:/Đồ uống.*45\.000 ₫/}).click();
    await expect(page.getByRole('dialog',{name:'Giao dịch báo cáo'})).toBeVisible();await scan('reports-drilldown');
    await page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true}).click();
    const trend=page.getByRole('region',{name:'Dòng tiền theo thời gian',exact:true});
    await trend.scrollIntoViewIfNeeded();await scan('reports-trend');
    await page.getByRole('region',{name:'Biến động số dư',exact:true}).scrollIntoViewIfNeeded();await scan('reports-balance');

    expect(errors).toEqual([]);
  }finally{
    await writeFile(info.outputPath('accessibility.json'),JSON.stringify({commit:process.env.GITHUB_SHA,platform:process.platform,node:process.version,browser:browser.version(),axeSha256:sha256,states,pageErrors:errors,limitations:'Automated axe WCAG tags and bounding-box measurement; 44px product target flags require context/spacing review. Not WCAG certification or real-device validation.'},null,2));
  }
});
