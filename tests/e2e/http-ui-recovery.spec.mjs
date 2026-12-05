import { test, expect } from '@playwright/test';
import { createMockLedgerStore } from '../../.test-build/mocks/ledger-store.js';

const origin='http://127.0.0.1:4178';
const clock=()=>Date.parse('2026-12-04T05:00:00Z');
const nav=(page,name)=>page.locator('nav:visible').getByRole('button',{name,exact:true}).click();
const json=(route,body,status=200)=>route.fulfill({status,json:body,headers:{'cache-control':'no-store'}});
const makeStore=()=>createMockLedgerStore(clock);
const noWorker=page=>page.evaluate(async()=>!navigator.serviceWorker.controller&&(await navigator.serviceWorker.getRegistrations()).length===0);

test.beforeEach(async({page})=>{await page.clock.setFixedTime(new Date(clock()));});

test('DUC-22 real-mode UI: boot loading, HTTP failure, explicit retry and empty snapshot',async({page})=>{
  const seed=makeStore().read();
  const empty={...seed,accounts:[],categories:[],transactions:[],rules:[],budgets:[],recurringErrors:[],balances:{},totals:{income:0,expense:0}};
  let reads=0,posts=0,release;
  const barrier=new Promise(resolve=>{release=resolve;});
  await page.route(origin+'/api/v1/**',async route=>{
    if(route.request().method()!=='GET'){posts++;return json(route,{},500);}
    reads++;
    if(reads===1){await barrier;return json(route,{},503);}
    return json(route,empty);
  });
  try{
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await expect(page.getByRole('status')).toHaveText('Đang tải dữ liệu…');
    await expect.poll(()=>reads).toBe(1);
  }finally{release();}
  await expect(page.getByRole('heading',{name:'Không thể kết nối dữ liệu'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toHaveCount(0);
  expect(reads).toBe(1);
  await page.getByRole('button',{name:'Thử lại',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  await expect(page.locator('.mk-balance strong')).toHaveText('0 ₫');
  await nav(page,'Tài khoản');
  await expect(page.getByRole('heading',{name:'Chưa có tài khoản hoạt động'})).toBeVisible();
  await nav(page,'Giao dịch');
  await expect(page.getByRole('heading',{name:'Chưa có giao dịch trong kỳ'})).toBeVisible();
  await page.getByRole('button',{name:'Định kỳ',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Chưa có quy tắc'})).toBeVisible();
  expect(reads).toBe(2);expect(posts).toBe(0);expect(await noWorker(page)).toBe(true);
});

test('DUC-22 real-mode UI: rejected write, ambiguous committed write, blocked replay and explicit reconciliation',async({page})=>{
  const store=makeStore();let reads=0,posts=0,failRead=false,release;
  const barrier=new Promise(resolve=>{release=resolve;});
  const initial=store.read();
  await page.route(origin+'/api/v1/**',async route=>{
    if(route.request().method()==='GET'){
      reads++;
      if(failRead){failRead=false;return json(route,{},503);}
      return json(route,store.read());
    }
    posts++;
    const command=route.request().postDataJSON();
    if(posts===1)return json(route,{ok:false,error:{code:'VALIDATION_FAILED',message:'Dữ liệu kiểm thử không hợp lệ.'}},422);
    if(posts===2){
      const result=store.execute(command);
      expect(result.ok).toBe(true);
      await barrier;
      return route.abort('failed');
    }
    return json(route,{ok:false,error:{code:'CONFLICT',message:'Unexpected extra write'}},409);
  });
  await page.goto(origin);
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  const total=page.locator('.mk-balance strong'),before=await total.innerText();
  await nav(page,'Tài khoản');
  await page.getByRole('button',{name:'Thêm tài khoản',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Thêm tài khoản'});
  const label=form.getByLabel('Tên tài khoản',{exact:true}),amount=form.getByLabel('Số dư ban đầu',{exact:true});
  const save=form.getByRole('button',{name:'Tạo tài khoản',exact:true});
  await label.fill('QA HTTP recovery');await amount.fill('12345');
  await save.click();
  await expect(form.getByRole('alert')).toHaveText('Dữ liệu kiểm thử không hợp lệ.');
  await expect(label).toHaveValue('QA HTTP recovery');
  expect(store.read()).toEqual(initial);expect(posts).toBe(1);
  try{
    await save.click();
    await expect.poll(()=>posts).toBe(2);
    await expect(save).toBeDisabled();
    expect(store.read().accounts.filter(a=>a.label==='QA HTTP recovery')).toHaveLength(1);
  }finally{release();}
  await expect(form.getByRole('alert')).toContainText('Chưa xác định được kết quả thao tác');
  await expect(save).toBeEnabled();
  await save.click();
  await expect(form.getByRole('alert')).toContainText('Chưa xác định được kết quả thao tác');
  expect(posts).toBe(2);
  // Review from the unobscured session banner; dismiss dirty form explicitly.
  page.once('dialog',d=>d.accept());
  await form.getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByText('QA HTTP recovery',{exact:true})).toHaveCount(0);
  const review=page.getByRole('button',{name:'Đối chiếu dữ liệu',exact:true});
  failRead=true;await review.click();
  await expect(page.getByText('Chưa thể đối chiếu dữ liệu. Các thao tác ghi vẫn bị khóa.',{exact:false})).toBeVisible();
  await expect(page.getByRole('button',{name:'Đã kiểm tra, mở lại thao tác ghi'})).toHaveCount(0);
  await review.click();
  await expect(page.getByText('QA HTTP recovery',{exact:true})).toBeVisible();
  const resume=page.getByRole('button',{name:'Đã kiểm tra, mở lại thao tác ghi'});
  await expect(resume).toBeVisible();
  page.once('dialog',d=>d.dismiss());await resume.click();await expect(resume).toBeVisible();
  page.once('dialog',d=>d.accept());await resume.click();await expect(resume).toHaveCount(0);
  await nav(page,'Tổng quan');
  const numeric=text=>Number(text.replace(/\D/g,''));
  await expect(total).toHaveText((numeric(before)+12345).toLocaleString('vi-VN')+' ₫');
  expect(posts).toBe(2);expect(reads).toBe(3);expect(await noWorker(page)).toBe(true);
});

test('DUC-9 real-mode budget: rejected create, ambiguous committed create, reconciliation without replay',async({page})=>{
  const store=makeStore();let reads=0,posts=0,release;
  const barrier=new Promise(resolve=>{release=resolve;});
  const initial=store.read();
  const commands=[];
  await page.route(origin+'/api/v1/**',async route=>{
    if(route.request().method()==='GET'){reads++;return json(route,store.read());}
    posts++;
    const command=route.request().postDataJSON();commands.push(command);
    if(posts===1)return json(route,{ok:false,error:{code:'VALIDATION_FAILED',message:'Ngân sách kiểm thử chưa hợp lệ.'}},422);
    if(posts===2){
      const result=store.execute(command);expect(result.ok).toBe(true);
      await barrier;
      return route.abort('failed');
    }
    return json(route,{ok:false,error:{code:'CONFLICT',message:'Unexpected extra write'}},409);
  });
  await page.goto(origin);await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  await nav(page,'Phân tích');await page.getByRole('button',{name:'Thêm ngân sách',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Thêm ngân sách'});
  const label=form.getByLabel('Tên ngân sách',{exact:true}),limit=form.getByLabel('Hạn mức (VND)',{exact:true});
  const save=form.getByRole('button',{name:'Lưu ngân sách',exact:true});
  await label.fill('QA HTTP ngân sách');await limit.fill('1000000');
  await save.click();await expect(form.getByRole('alert')).toHaveText('Ngân sách kiểm thử chưa hợp lệ.');
  await expect(label).toHaveValue('QA HTTP ngân sách');
  expect(store.read()).toEqual(initial);expect(posts).toBe(1);
  try{
    await save.click();await expect.poll(()=>posts).toBe(2);await expect(save).toBeDisabled();
    expect(store.read().budgets).toHaveLength(1);
  }finally{release();}
  await expect(form.getByRole('alert')).toContainText('Chưa xác định được kết quả thao tác');
  await expect(save).toBeDisabled();
  page.once('dialog',d=>d.accept());await form.getByRole('button',{name:'Đóng',exact:true}).click();
  await expect(form).toHaveCount(0);
  await expect(page.locator('[data-budget-id]')).toHaveCount(0);
  await page.getByRole('button',{name:'Đối chiếu dữ liệu',exact:true}).click();
  await expect(page.locator('[data-budget-id]')).toContainText('QA HTTP ngân sách');
  const resume=page.getByRole('button',{name:'Đã kiểm tra, mở lại thao tác ghi'});
  await expect(resume).toBeVisible();
  page.once('dialog',d=>d.accept());await resume.click();await expect(resume).toHaveCount(0);
  await nav(page,'Tổng quan');await expect(page.getByRole('progressbar',{name:'QA HTTP ngân sách'})).toBeVisible();
  expect(commands.map(c=>c.type)).toEqual(['budget.action','budget.action']);
  expect(posts).toBe(2);expect(reads).toBe(2);expect(await noWorker(page)).toBe(true);
  expect(store.read().budgets).toHaveLength(1);expect(store.read().transactions).toEqual(initial.transactions);expect(store.read().balances).toEqual(initial.balances);
});
