import { chromium } from '../e2e/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';

const origin='http://127.0.0.1:4176';
const server=spawn('yarn',['vite','preview','tests/msw-spike','--host','127.0.0.1','--port','4176','--strictPort'],{stdio:'inherit'});
let browser;
try{
  let ready=false;
  for(let i=0;i<50;i++){try{ready=(await fetch(origin)).ok;if(ready)break;}catch{}await delay(200);}
  assert.ok(ready,'Fixture server not ready');
  browser=await chromium.launch();
  const context=await browser.newContext({serviceWorkers:'allow'});
  // Fixture only uses localhost. No external services or personal data.
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();
  await page.goto(origin);
  await page.getByRole('heading',{name:'Mock disabled'}).waitFor();
  assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length),0);
  const nonMock=async()=>page.evaluate(async()=>{try{const r=await fetch('/api/v1/ledger');const b=await r.json();return b.version==='v1';}catch{return false;}});
  assert.equal(await nonMock(),false);
  await page.goto(origin+'/?mock=1');
  await page.getByRole('heading',{name:'Mock ready',exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
  const result=await page.evaluate(async()=>{
    const read=async()=> (await fetch('/api/v1/ledger')).json();
    const before=await read();
    const body={type:'transaction.save',id:'spike-browser',draft:{kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic'}};
    const send=async()=>fetch('/api/v1/ledger/commands',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const response=await send(),data=await response.json();
    const duplicate=await send();
    const after=await read();
    let timeout=false;try{await fetch('/spike/slow',{signal:AbortSignal.timeout(25)});}catch{timeout=true;}
    return {before:before.balances['cash-1'],after:after.balances['cash-1'],status:response.status,ok:data.ok,duplicate:duplicate.status,timeout};
  });
  assert.equal(result.status,200);assert.equal(result.ok,true);assert.equal(result.after,result.before-1000);assert.equal(result.duplicate,409);assert.equal(result.timeout,true);
  await page.getByRole('button',{name:'Run typed HTTP'}).click();
  await page.getByText('Typed HTTP passed',{exact:true}).waitFor({timeout:15000});
  console.log('Browser typed HTTP passed: actual client, ambiguous write reconciliation, abort, typed errors and idempotent recurring sync');
  await page.getByRole('button',{name:'Stop mocking'}).click();
  await page.getByRole('heading',{name:'Mock stopped'}).waitFor();
  assert.equal(await nonMock(),false);
  await context.close();
  console.log('Browser spike passed: opt-in disabled, worker readiness before initial GET, actual fetch mutation/duplicate, timeout, stop and no mock fallback');
}finally{await browser?.close();server.kill();}
