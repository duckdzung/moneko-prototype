import { chromium } from '../e2e/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
const server=spawn('yarn',['vite','preview','tests/router-spike','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'inherit'});
let browser;
try {
  const url='http://127.0.0.1:4175';
  let ready=false;
  for(let i=0;i<50;i++){try{ready=(await fetch(url)).ok;if(ready)break;}catch{}await delay(200);}
  assert.ok(ready,'Preview not ready');
  browser=await chromium.launch();
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'/transactions');
  await page.getByRole('heading',{name:'Transactions'}).waitFor();
  await page.reload();await page.getByRole('heading',{name:'Transactions'}).waitFor();
  await page.getByRole('link',{name:'Overview'}).click();await page.getByRole('heading',{name:'Overview'}).waitFor();
  await page.getByRole('textbox',{name:'Draft'}).fill('a');
  await page.getByRole('link',{name:'Transactions'}).click();
  await page.getByRole('alert').waitFor();
  await page.getByRole('button',{name:'Stay'}).click();
  await page.getByRole('heading',{name:'Overview'}).waitFor();
  await page.goBack();await page.getByRole('alert').waitFor();
  await page.getByRole('button',{name:'Discard'}).click();await page.getByRole('heading',{name:'Transactions'}).waitFor();
  await page.goForward();await page.getByRole('heading',{name:'Overview'}).waitFor();
  await page.goto(url+'/missing');await page.getByRole('heading',{name:'Not found'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Router spike passed: direct route, reload, navigation, dirty link/POP blocker, forward, wildcard.');
} finally {await browser?.close();server.kill();}
