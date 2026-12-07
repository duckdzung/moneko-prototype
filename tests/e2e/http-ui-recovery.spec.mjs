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

const accountRecoveryVi={
  overview:'Tổng quan',accounts:'Tài khoản',add:'Thêm tài khoản',name:'Tên tài khoản',balance:'Số dư ban đầu',save:'Tạo tài khoản',
  rejected:'Dữ liệu kiểm thử không hợp lệ.',blocked:'Chưa xác định được kết quả thao tác',close:'Đóng',
  review:'Đối chiếu dữ liệu',failed:'Chưa thể đối chiếu dữ liệu. Các thao tác ghi vẫn bị khóa.',resume:'Đã kiểm tra, mở lại thao tác ghi',
  amountLocale:'vi-VN',currency:' ₫',
};
const accountRecoveryEn={
  overview:'Overview',accounts:'Accounts',add:'Add account',name:'Account name',balance:'Opening balance',save:'Create account',
  rejected:'Could not save the changes. Check the information and try again.',blocked:'The result of the action is unknown. Review your data before continuing.',close:'Close',
  review:'Reconcile data',failed:'Couldn’t reconcile your data. Changes are still blocked.',resume:'I’ve reviewed the data. Re-enable changes',
  amountLocale:'en-US',currency:' VND',
};

const accountRecovery=(copy,locale)=>async({page})=>{
  if(locale==='en')await page.addInitScript(()=>localStorage.setItem('moneko.locale','en'));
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
  await expect(page.getByRole('heading',{name:copy.overview,exact:true})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  const total=page.locator('.mk-balance strong'),before=await total.innerText();
  await nav(page,copy.accounts);
  await page.getByRole('button',{name:copy.add,exact:true}).click();
  const form=page.getByRole('dialog',{name:copy.add});
  const label=form.getByLabel(copy.name,{exact:true}),amount=form.getByLabel(copy.balance,{exact:true});
  const save=form.getByRole('button',{name:copy.save,exact:true});
  await label.fill('QA HTTP recovery');await amount.fill('12345');
  await save.click();
  await expect(form.getByRole('alert')).toHaveText(copy.rejected);
  await expect(label).toHaveValue('QA HTTP recovery');
  expect(store.read()).toEqual(initial);expect(posts).toBe(1);
  try{
    await save.click();
    await expect.poll(()=>posts).toBe(2);
    await expect(save).toBeDisabled();
    expect(store.read().accounts.filter(a=>a.label==='QA HTTP recovery')).toHaveLength(1);
  }finally{release();}
  await expect(form.getByRole('alert')).toContainText(copy.blocked);
  await expect(save).toBeEnabled();
  await save.click();
  await expect(form.getByRole('alert')).toContainText(copy.blocked);
  expect(posts).toBe(2);
  // Review from the unobscured session banner; dismiss dirty form explicitly.
  page.once('dialog',d=>d.accept());
  await form.getByRole('button',{name:copy.close,exact:true}).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByText('QA HTTP recovery',{exact:true})).toHaveCount(0);
  const review=page.getByRole('button',{name:copy.review,exact:true});
  failRead=true;await review.click();
  await expect(page.getByText(copy.failed,{exact:false})).toBeVisible();
  await expect(page.getByRole('button',{name:copy.resume})).toHaveCount(0);
  await review.click();
  await expect(page.getByText('QA HTTP recovery',{exact:true})).toBeVisible();
  const resume=page.getByRole('button',{name:copy.resume});
  await expect(resume).toBeVisible();
  page.once('dialog',d=>d.dismiss());await resume.click();await expect(resume).toBeVisible();
  page.once('dialog',d=>d.accept());await resume.click();await expect(resume).toHaveCount(0);
  await nav(page,copy.overview);
  const numeric=text=>Number(text.replace(/\D/g,''));
  await expect(total).toHaveText((numeric(before)+12345).toLocaleString(copy.amountLocale)+copy.currency);
  expect(posts).toBe(2);expect(reads).toBe(3);expect(await noWorker(page)).toBe(true);
};

test('DUC-22 real-mode UI: rejected write, ambiguous committed write, blocked replay and explicit reconciliation',accountRecovery(accountRecoveryVi,'vi'));
test('DUC-34 real-mode UI: rejected write, ambiguous committed write, blocked replay and explicit reconciliation in English',accountRecovery(accountRecoveryEn,'en'));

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
