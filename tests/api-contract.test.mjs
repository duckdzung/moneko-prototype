import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockLedgerStore } from '../.test-build/mocks/ledger-store.js';
import { API_PATHS } from '../.test-build/api/contracts.js';
const clock=()=>Date.parse('2026-12-04T05:00:00Z');
const tx=(overrides={})=>({kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic',...overrides});
const rule=(overrides={})=>({id:'qa-rule',kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',fee:0,feeCategory:'',note:'Synthetic',interval:1,unit:'day',start:'2026-12-04',end:'',...overrides});
const success=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r.data;};
const failure=r=>{assert.equal(r.ok,false,JSON.stringify(r));return r.error;};
test('DUC-20 deterministic fixture, JSON-only snapshot, isolation and reset',()=>{
  const a=createMockLedgerStore(clock),b=createMockLedgerStore(clock);
  assert.equal(API_PATHS.snapshot,'/api/v1/ledger');
  const before=a.read();assert.deepEqual(before,b.read());
  assert.deepEqual(JSON.parse(JSON.stringify(before)),before);
  assert.equal(before.transactions[0].date,'2026-12-04');assert.equal(before.transactions[0].icon,'Coffee');
  before.accounts[0].label='Changed outside';before.rules[0].generated.length=0;
  assert.deepEqual(a.read(),b.read());
  success(a.execute({type:'transaction.save',id:'qa-tx',draft:tx()}));
  assert.equal(a.read().revision,1);assert.deepEqual(a.reset(),b.read());
});
test('DUC-20 invalid request shape and unsafe integer never mutate state',()=>{
  const s=createMockLedgerStore(clock),before=s.read();
  for(const body of [null,[],{}, {type:'unknown'}, {type:'transaction.save',id:'qa',draft:tx({amount:1.25})},{type:'transaction.save',id:'qa',draft:tx({amount:9007199254740992})},{type:'transaction.save',id:'qa',draft:tx({date:'2026-02-30'})},{type:'transaction.save',id:'qa',draft:tx({Icon:'Wallet'})},{type:'rule.action',action:{type:'create',rule:{...rule(),generated:[]},selected:[]}},{type:'account.save',draft:{label:'QA',type:'cash',openingBalance:0,icon:'constructor',tone:'green',note:''}},{type:'category.change',change:{action:'save',record:{id:'qa',type:'expense',parentId:null,value:'QA',icon:'constructor',tone:'green',order:0,archived:false}}}]){
    assert.equal(failure(s.execute(body)).code,'INVALID_BODY');assert.deepEqual(s.read(),before);
  }
});
test('DUC-20 transfer fee and adjustment use one ledger and derived balances',()=>{
  const s=createMockLedgerStore(clock),before=s.read();
  const after=success(s.execute({type:'transaction.save',id:'qa-transfer',draft:tx({kind:'transfer',amount:25000,target:'bank-1',fee:500,feeCategory:'e101'})}));
  assert.equal(after.balances['cash-1'],before.balances['cash-1']-25500);
  assert.equal(after.balances['bank-1'],before.balances['bank-1']+25000);
  assert.equal(after.totals.expense,before.totals.expense+500);
  const adjusted=success(s.execute({type:'adjustment.save',id:'qa-adjust',account:'cash-1',delta:-1000,note:'Synthetic'}));
  assert.equal(adjusted.balances['cash-1'],after.balances['cash-1']-1000);
  assert.deepEqual(adjusted.totals,after.totals);
});
test('DUC-20 archived category retention and account reference guard',()=>{
  const s=createMockLedgerStore(clock);
  const before=s.read();failure(s.execute({type:'account.action',id:'bank-1',action:'archive'}));assert.deepEqual(s.read(),before);
  success(s.execute({type:'category.change',change:{action:'archive',id:'e012'}}));
  const archived=s.read();failure(s.execute({type:'transaction.save',id:'new',draft:tx({category:'e012'})}));assert.deepEqual(s.read(),archived);
  success(s.execute({type:'transaction.save',id:'seed-tx-1',originalId:'seed-tx-1',draft:tx({category:'e012',amount:46000})}));
});
test('DUC-20 catch-up is idempotent and deleted occurrence is not regenerated',()=>{
  let now=clock();const s=createMockLedgerStore(()=>now);
  const created=success(s.execute({type:'rule.action',action:{type:'create',rule:rule(),selected:[]}}));
  const first=created.rules.find(r=>r.id==='qa-rule').generated[0].transactionId;
  assert.equal(first,'recurring:qa-rule:2026-12-04');
  success(s.execute({type:'transaction.delete',id:first}));
  now+=2*86400000;
  const caught=success(s.execute({type:'recurring.sync'}));
  assert.equal(caught.rules.find(r=>r.id==='qa-rule').generated.length,3);
  assert.equal(caught.transactions.filter(t=>t.id.startsWith('recurring:qa-rule:')).length,2);
  assert.ok(!caught.transactions.some(t=>t.id===first));
  assert.deepEqual(success(s.execute({type:'recurring.sync'})),caught);
});
test('DUC-20 failed recurring batch is atomic, retry after repair succeeds',()=>{
  let now=clock();const s=createMockLedgerStore(()=>now);
  const created=success(s.execute({type:'account.save',draft:{label:'QA Capacity',type:'cash',openingBalance:Number.MAX_SAFE_INTEGER-100000000,icon:'Banknote',tone:'green',note:''}}));
  const account=created.accounts.find(a=>a.label==='QA Capacity');
  // A future rule with a batch that exceeds the remaining absolute exposure.
  success(s.execute({type:'rule.action',action:{type:'create',rule:rule({id:'qa-large',amount:60000000,start:'2026-12-05'}),selected:[]}}));
  now+=86400000;
  const before=s.read(),blocked=success(s.execute({type:'recurring.sync'}));
  const old=before.rules.find(r=>r.id==='qa-large'),after=blocked.rules.find(r=>r.id==='qa-large');
  assert.deepEqual(after,old);assert.ok(blocked.recurringErrors.some(e=>e.id==='qa-large'));assert.ok(!blocked.transactions.some(t=>t.id.startsWith('recurring:qa-large:')));
  success(s.execute({type:'account.save',id:account.id,draft:{label:'QA Capacity',type:'cash',openingBalance:0,icon:'Banknote',tone:'green',note:''}}));
  const repaired=success(s.execute({type:'recurring.sync'}));
  assert.equal(repaired.rules.find(r=>r.id==='qa-large').generated.length,1);
  assert.ok(!repaired.recurringErrors.some(e=>e.id==='qa-large'));
  assert.deepEqual(success(s.execute({type:'recurring.sync'})),repaired);
});
