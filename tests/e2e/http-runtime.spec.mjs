import { test, expect } from '@playwright/test';
test('DUC-21 runtime: actual HTTP worker starts before first ledger GET; default build has no mock fallback',async({page,browser})=>{
  await page.clock.setFixedTime(new Date('2026-12-04T05:00:00Z'));
  const responses=[];
  page.on('response',r=>{if(r.url().endsWith('/api/v1/ledger'))responses.push(r.status());});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Tổng quan',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/mockServiceWorker.js'))).toBe(true);
  const result=await page.evaluate(async()=>{const r=await fetch('/api/v1/ledger');return {status:r.status,body:await r.json()};});
  expect(result.status).toBe(200);expect(result.body.version).toBe('v1');
  const isolated=await browser.newContext();const real=await isolated.newPage();
  try{
    await real.goto('http://127.0.0.1:4175/');
    await expect(real.getByRole('heading',{name:'Không thể kết nối dữ liệu'})).toBeVisible();
    expect(await real.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
    await expect(real.getByRole('heading',{name:'Tổng quan',exact:true})).toHaveCount(0);
  }finally{await isolated.close();}
});
