import assert from 'node:assert/strict';
import { setupServer } from 'msw/node';
import { makeHandlers } from '../../.msw-spike-build/tests/msw-spike/handlers.js';
import { createMockLedgerStore } from '../../.msw-spike-build/src/mocks/ledger-store.js';

const origin='http://127.0.0.1:1';
const store=createMockLedgerStore(()=>Date.parse('2026-12-04T05:00:00Z'));
const server=setupServer(...makeHandlers(origin,store));
const read=async()=>{const r=await fetch(origin+'/api/v1/ledger');assert.equal(r.status,200);return r.json();};
const command=async(body,expected=200)=>{const r=await fetch(origin+'/api/v1/ledger/commands',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,expected);return r.json();};
await assert.rejects(fetch(origin+'/api/v1/ledger'));
server.listen({onUnhandledFrame:'error'});
try {
  const initial=await read();
  const tx={type:'transaction.save',id:'spike-tx',draft:{kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic'}};
  const created=await command(tx);
  assert.equal(created.ok,true);
  assert.equal(created.data.balances['cash-1'],initial.balances['cash-1']-1000);
  assert.deepEqual(await read(),created.data);
  await command(tx,409);
  await command({type:'unknown'},400);
  await command({type:'transaction.delete',id:'absent'},404);
  await command({...tx,id:'spike-invalid',draft:{...tx.draft,category:'i011'}},422);
  assert.deepEqual(await read(),created.data);
  assert.equal((await fetch(origin+'/spike/server-error')).status,500);
  await assert.rejects(fetch(origin+'/spike/network'));
  await assert.rejects(fetch(origin+'/spike/slow',{signal:AbortSignal.timeout(25)}));
  const abort=new AbortController();abort.abort();
  await assert.rejects(fetch(origin+'/spike/slow',{signal:abort.signal}));
  await assert.rejects(fetch(origin+'/api/v1/unexpected'));
  store.reset();assert.deepEqual(await read(),initial);
  console.log('Node spike passed: intercept, mutation, 400/404/409/422/500, network failure, timeout/abort, strict unknown route, reset');
}finally {server.close();}
await assert.rejects(fetch(origin+'/api/v1/ledger'));
console.log('Node interception disabled after close');
