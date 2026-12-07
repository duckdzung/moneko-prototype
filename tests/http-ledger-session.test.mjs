import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockLedgerStore } from '../.test-build/mocks/ledger-store.js';
import { createHttpLedgerSession } from '../.test-build/api/ledger-session.js';
import { ApiClientError } from '../.test-build/api/client.js';

const fixture=()=>createMockLedgerStore(()=>Date.parse('2026-12-04T05:00:00Z'));
const tx=(id='qa-session')=>({type:'transaction.save',id,draft:{kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic'}});
const account={type:'account.save',draft:{label:'QA Cash',type:'cash',openingBalance:0,icon:'Banknote',tone:'green',note:''}};

test('DUC-21 session: no optimistic writes, no overlapping mutation, stable snapshot',async()=>{
  const store=fixture(),initial=store.read();let release,calls=0,notified=0;
  const api={read:async()=>store.read(),execute:command=>{calls++;return new Promise(resolve=>{release=()=>resolve(store.execute(command));});}};
  const session=createHttpLedgerSession(api,initial);
  const unsubscribe=session.subscribe(()=>notified++);
  const pending=session.execute(tx());
  assert.equal(session.getState().busy,true);
  assert.equal(session.getState().snapshot,initial);
  assert.equal((await session.execute(tx('overlap'))).error.code,'BUSY');
  assert.equal(await session.syncRecurring(),undefined);assert.equal(calls,1);
  release();assert.equal((await pending).ok,true);
  assert.equal(session.getState().busy,false);assert.deepEqual(session.getState().snapshot,store.read());
  assert.ok(notified>=2);unsubscribe();
});
test('DUC-21 session: known domain failure leaves confirmed snapshot untouched',async()=>{
  const store=fixture(),initial=store.read();
  const rejected={ok:false,error:{code:'VALIDATION_FAILED',message:'Synthetic rejection',fieldErrors:{amount:'Synthetic detail'}}};
  const session=createHttpLedgerSession({read:async()=>store.read(),execute:async()=>rejected},initial);
  const result=await session.execute(tx());
  assert.equal(result,rejected);assert.equal(session.getState().snapshot,initial);assert.equal(session.getState().writeBlocked,false);
});
test('DUC-21 session: ambiguous committed write requires read reconciliation and explicit review',async()=>{
  const store=fixture(),initial=store.read();let calls=0,reads=0;
  const session=createHttpLedgerSession({read:async()=>{reads++;return store.read();},execute:async command=>{calls++;const result=store.execute(command);if(calls===1)throw new ApiClientError('TIMEOUT','Synthetic timeout',undefined,true);return result;}},initial);
  assert.equal((await session.execute(tx())).error.code,'RECONCILIATION_REQUIRED');
  assert.equal(session.getState().snapshot,initial);
  assert.deepEqual(session.getState().notice,{kind:'blocked'});
  assert.equal(session.getState().writeBlocked,true);assert.equal(session.resumeAfterReview(),false);
  assert.equal((await session.execute(tx('blocked'))).error.code,'RECONCILIATION_REQUIRED');
  assert.equal(await session.syncRecurring(),undefined);assert.equal(calls,1);
  assert.equal(await session.reconcile(),true);assert.equal(reads,1);
  assert.deepEqual(session.getState().notice,{kind:'reviewed'});
  assert.equal(session.getState().snapshot.transactions.filter(t=>t.id==='qa-session').length,1);
  assert.equal(session.getState().writeBlocked,true);
  assert.equal(session.resumeAfterReview(),true);
  assert.equal(session.getState().notice,null);
  assert.equal((await session.execute(tx('new-reviewed-command'))).ok,true);
  assert.equal(calls,2);assert.equal(store.read().transactions.filter(t=>t.id==='qa-session').length,1);
});
test('DUC-21 session: reconciliation failure keeps writes blocked',async()=>{
  const store=fixture();let calls=0;
  const session=createHttpLedgerSession({read:async()=>{throw new Error('offline');},execute:async()=>{calls++;throw new ApiClientError('NETWORK','Offline',undefined,true);}},store.read());
  await session.execute(tx());assert.equal(await session.reconcile(),false);
  assert.deepEqual(session.getState().notice,{kind:'failed'});
  assert.equal(session.resumeAfterReview(),false);assert.equal(session.getState().writeBlocked,true);assert.equal(calls,1);
});
test('DUC-21 session: known pre-dispatch failure permits a corrected command',async()=>{
  const store=fixture();let calls=0;
  const session=createHttpLedgerSession({read:async()=>store.read(),execute:async command=>{calls++;if(calls===1)throw new ApiClientError('INVALID_REQUEST','Invalid request');return store.execute(command);}},store.read());
  assert.deepEqual(await session.execute(tx()),{ok:false,error:{code:'TRANSPORT',message:'Invalid request'}});
  assert.deepEqual(session.getState().notice,{kind:'transport',diagnostic:'Invalid request'});
  assert.equal(session.getState().writeBlocked,false);
  assert.equal((await session.execute(tx())).ok,true);assert.equal(calls,2);
  assert.equal(session.getState().notice,null);
});
test('DUC-21 session: account mutation refreshes recurring with one serialized session',async()=>{
  const store=fixture();const commands=[];
  const session=createHttpLedgerSession({read:async()=>store.read(),execute:async command=>{commands.push(command.type);return store.execute(command);}},store.read());
  const result=await session.execute(account);
  assert.equal(result.ok,true);assert.ok(result.accountId);
  assert.deepEqual(commands,['account.save','recurring.sync']);assert.deepEqual(session.getState().snapshot,store.read());
});
test('DUC-21 session: confirmed mutation stays successful when follow-up sync times out',async()=>{
  const store=fixture();let calls=0;
  const session=createHttpLedgerSession({read:async()=>store.read(),execute:async command=>{calls++;if(calls===2)throw new ApiClientError('TIMEOUT','Synthetic timeout',undefined,true);return store.execute(command);}},store.read());
  const result=await session.execute(account);
  assert.equal(result.ok,true);assert.equal(calls,2);assert.equal(session.getState().writeBlocked,true);
  assert.ok(session.getState().snapshot.accounts.some(a=>a.id===result.accountId));
});
test('DUC-34 session: a recurring follow-up rejection preserves its diagnostic without blocking the confirmed write',async()=>{
  const store=fixture(),commands=[];
  const diagnostic='Chưa xác định được kết quả thao tác. Hãy đối chiếu dữ liệu trước khi tiếp tục.';
  const session=createHttpLedgerSession({read:async()=>store.read(),execute:async command=>{
    commands.push(command.type);
    return command.type==='recurring.sync' ? {ok:false,error:{code:'VALIDATION_FAILED',message:diagnostic}} : store.execute(command);
  }},store.read());
  const result=await session.execute(account);
  assert.equal(result.ok,true);
  assert.deepEqual(commands,['account.save','recurring.sync']);
  assert.equal(session.getState().writeBlocked,false);
  assert.deepEqual(session.getState().notice,{kind:'recurringSync',diagnostic});
});
test('DUC-21 session: reject stale or inconsistent same-revision responses',async()=>{
  const store=fixture();const before=store.read();const next=store.execute(tx()).data;
  const old=createHttpLedgerSession({read:async()=>before,execute:async()=>({ok:true,data:before})},next);
  assert.equal((await old.execute(tx())).error.code,'RECONCILIATION_REQUIRED');assert.equal(old.getState().snapshot,next);
  const altered=structuredClone(next);altered.accounts[0].label='Different';
  const inconsistent=createHttpLedgerSession({read:async()=>next,execute:async()=>({ok:true,data:altered})},next);
  assert.equal((await inconsistent.execute(tx())).error.code,'RECONCILIATION_REQUIRED');assert.equal(inconsistent.getState().snapshot,next);
});

test('DUC-21 session: real API mode never triggers prototype recurring sync on account change',async()=>{
  const store=fixture(),commands=[];
  const session=createHttpLedgerSession({read:async()=>store.read(),execute:async command=>{commands.push(command.type);return store.execute(command);}},store.read(),{refreshRecurring:false});
  assert.equal((await session.execute(account)).ok,true);assert.deepEqual(commands,['account.save']);
});
