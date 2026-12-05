import test from 'node:test';
import assert from 'node:assert/strict';
import {createMockLedgerStore} from '../.test-build/mocks/ledger-store.js';
import {isLedgerSnapshot,isLedgerCommand} from '../.test-build/api/validation.js';
import {projectBudgetSeries} from '../.test-build/domain/budget-lifecycle.js';
const all={mode:'all'},selected=(...ids)=>({mode:'selected',ids});
const at=d=>Date.parse(d+'T05:00:00Z');
const fixture=()=>{let day='2026-12-04';return {store:createMockLedgerStore(()=>at(day)),setDay:d=>{day=d;}};};
const draft={name:'Ăn uống',limit:150000,cycle:'month',repeating:true,filter:{accounts:all,categories:selected('e01')}};
const create=(id='b1',overrides={})=>({type:'budget.action',change:{action:'create',id,draft:{...draft,...overrides}}});
const edit=(config,id='b1')=>({type:'budget.action',change:{action:'edit',id,config}});
const stop=(id='b1')=>({type:'budget.action',change:{action:'stop',id}});
const ok=(store,cmd)=>{const r=store.execute(cmd);assert.equal(r.ok,true,JSON.stringify(r));assert.equal(isLedgerSnapshot(r.data),true);return r.data;};
const bad=(store,cmd,code)=>{const before=store.read();const r=store.execute(cmd);assert.equal(r.ok,false,JSON.stringify(r));assert.equal(r.error.code,code);assert.deepEqual(store.read(),before);};
const view=(s,id='b1')=>projectBudgetSeries(s.budgets.find(b=>b.id===id),s.businessDay,s.transactions,s.categories);
const tx=(overrides={})=>({kind:'expense',amount:30000,account:'cash-1',target:'',category:'e011',date:'2026-12-20',fee:0,feeCategory:'',note:'Synthetic',...overrides});
test('DUC-9 create through typed ledger, isolation, existing spend, no balance changes',()=>{
 const {store}=fixture(),before=store.read();assert.deepEqual(before.budgets,[]);
 const cmd=create();assert.equal(isLedgerCommand(cmd),true);
 const next=ok(store,cmd);assert.equal(next.revision,before.revision+1);assert.equal(view(next)[0].spent,130000);
 assert.deepEqual(next.balances,before.balances);assert.deepEqual(next.transactions,before.transactions);
 next.budgets[0].periods[0].name='Outside';cmd.change.draft.name='Outside';
 assert.equal(store.read().budgets[0].periods[0].name,'Ăn uống');assert.deepEqual(store.reset().budgets,[]);
});
test('DUC-9 strict request/response schema, invalid selected refs and duplicate ID are atomic',()=>{
 const {store}=fixture();
 for(const override of [{limit:0},{name:' '},{filter:{accounts:selected('cash-1','cash-1'),categories:all}},{cycle:'custom',custom:{start:'2026-12-01',end:'2026-12-31'}},{extra:true}])bad(store,create('b1',override),'INVALID_BODY');
 for(const filter of [{accounts:selected('missing'),categories:all},{accounts:all,categories:selected('i011')}])bad(store,create('b1',{filter}),'VALIDATION_FAILED');
 const s=ok(store,create());bad(store,create(),'CONFLICT');
 for(const mutate of [v=>delete v.budgets,v=>v.budgets[0].periods=[],v=>v.budgets[0].periods[0].limit=-1,v=>v.budgets.push(v.budgets[0]),v=>v.budgets[0].stopped=true]){const x=structuredClone(s);mutate(x);assert.equal(isLedgerSnapshot(x),false);}
});
test('DUC-9 live transaction create/edit/delete recomputes budget without preventing overspend',()=>{
 const {store}=fixture();ok(store,create());
 const a=ok(store,{type:'transaction.save',id:'budget-tx',draft:tx()});assert.equal(view(a)[0].spent,160000);assert.equal(view(a)[0].status,'exceeded');
 const b=ok(store,{type:'transaction.save',id:'budget-tx',originalId:'budget-tx',draft:tx({amount:10000})});assert.equal(view(b)[0].spent,140000);
 const c=ok(store,{type:'transaction.delete',id:'budget-tx'});assert.equal(view(c)[0].spent,130000);
});
test('DUC-9 transfer fee only, source-account scope and adjustment excluded',()=>{
 const {store}=fixture();ok(store,create('b1',{filter:{accounts:selected('cash-1'),categories:all}}));ok(store,create('b2',{filter:{accounts:selected('bank-1'),categories:selected('e10')}}));
 const before=store.read(),a=ok(store,{type:'transaction.save',id:'budget-transfer',draft:tx({kind:'transfer',amount:50000,target:'bank-1',fee:2500,feeCategory:'e101'})});
 assert.equal(view(a)[0].spent,view(before)[0].spent+2500);assert.equal(view(a,'b2')[0].spent,0);
 const b=ok(store,{type:'adjustment.save',id:'budget-adjust',account:'cash-1',delta:-1000,note:'Synthetic'});assert.equal(view(b)[0].spent,view(a)[0].spent);
});
test('DUC-9 sync catches up and edit preserves ended configuration, stop no rollover',()=>{
 const {store,setDay}=fixture();ok(store,create());setDay('2027-02-01');
 const a=ok(store,{type:'recurring.sync'});assert.equal(a.budgets[0].periods.length,3);
 const b=ok(store,edit({name:'Mới',limit:200000,filter:{accounts:all,categories:all}}));assert.deepEqual(b.budgets[0].periods.slice(0,2),a.budgets[0].periods.slice(0,2));
 assert.equal(b.budgets[0].periods[2].limit,200000);
 const stopped=ok(store,stop());assert.equal(stopped.budgets[0].stopped,true);assert.equal(stopped.budgets[0].repeating,false);
 setDay('2027-04-01');assert.equal(ok(store,{type:'recurring.sync'}).budgets[0].periods.length,3);
});
test('DUC-9 selected category archive blocked until stopped, history blocks deletion; all scope exception',()=>{
 const {store}=fixture();ok(store,create('b1',{filter:{accounts:all,categories:selected('e012')}}));
 bad(store,{type:'category.change',change:{action:'archive',id:'e012'}},'VALIDATION_FAILED');
 ok(store,stop());ok(store,{type:'category.change',change:{action:'archive',id:'e012'}});
 assert.equal(view(store.read())[0].spent,45000);
 bad(store,{type:'category.change',change:{action:'delete',id:'e012'}},'VALIDATION_FAILED');
 bad(store,create('b2',{filter:{accounts:all,categories:selected('e012')}}),'VALIDATION_FAILED');
 ok(store,create('all',{filter:{accounts:all,categories:all}}));
 ok(store,{type:'category.change',change:{action:'archive',id:'e041'}});
});
test('DUC-9 category move recalculates existing budget, rejected command never commits period catch-up',()=>{
 const {store,setDay}=fixture();ok(store,create());
 const a=ok(store,{type:'category.change',change:{action:'move',id:'e011',parentId:'e10'}});
 assert.equal(view(a)[0].spent,45000);setDay('2027-01-01');
 bad(store,edit({name:'Invalid',limit:1000,filter:{accounts:selected('missing'),categories:all}}),'VALIDATION_FAILED');
 assert.equal(store.read().budgets[0].periods.length,1);
 assert.equal(ok(store,{type:'recurring.sync'}).budgets[0].periods.length,2);
});
test('DUC-9 archived selected account remains a filter for historical expenses',()=>{
 const {store}=fixture();const initial=ok(store,create('b1',{filter:{accounts:selected('cash-1'),categories:all}}));
 ok(store,{type:'adjustment.save',id:'zero-cash',account:'cash-1',delta:-initial.balances['cash-1'],note:'Synthetic zero'});
 const s=ok(store,{type:'account.action',id:'cash-1',action:'archive'});assert.equal(view(s)[0].spent,130000);
});

const remove=(id='b1')=>({type:'budget.action',change:{action:'delete',id}});
const reschedule=(schedule,config={name:'Ăn uống',limit:150000,filter:draft.filter})=>({type:'budget.action',change:{action:'edit',id:'b1',config,schedule}});
test('DUC-9 approved AC-07: delete entire series including history, never touch ledger transactions/balances/other budgets',()=>{
 const {store,setDay}=fixture();ok(store,create());ok(store,create('other'));setDay('2027-02-01');ok(store,{type:'recurring.sync'});
 const before=store.read();assert.equal(before.budgets[0].periods.length,3);
 const next=ok(store,remove());assert.deepEqual(next.budgets,[before.budgets[1]]);
 for(const key of ['transactions','balances','totals','accounts','categories','rules','recurringErrors'])assert.deepEqual(next[key],before[key]);
 bad(store,remove(),'NOT_FOUND');
});
test('DUC-9 approved AC-07/13: reject overlapping calendar schedule; permit later custom dates and preserve immutable history',()=>{
 const {store,setDay}=fixture();ok(store,create());setDay('2027-02-05');const before=ok(store,{type:'recurring.sync'});
 bad(store,reschedule({cycle:'year'}),'VALIDATION_FAILED');
 const next=ok(store,reschedule({cycle:'custom',custom:{start:'2027-02-01',end:'2027-03-03'}}));
 assert.deepEqual(next.budgets[0].periods.slice(0,-1),before.budgets[0].periods.slice(0,-1));
 assert.equal(next.budgets[0].cycle,'custom');assert.equal(next.budgets[0].repeating,false);
 assert.deepEqual(next.transactions,before.transactions);assert.deepEqual(next.balances,before.balances);
 setDay('2027-04-01');assert.equal(ok(store,{type:'recurring.sync'}).budgets[0].periods.length,3);
});
test('DUC-9 approved AC-12: explicit unused account reference blocks delete; all scope and archive unaffected',()=>{
 const {store}=fixture();const created=store.execute({type:'account.save',draft:{label:'Unused',type:'cash',openingBalance:0,icon:'Banknote',tone:'green',note:''}});assert.equal(created.ok,true);
 const id=created.accountId,del={type:'account.action',id,action:'delete'};
 ok(store,create('b1',{filter:{accounts:selected(id),categories:all}}));bad(store,del,'VALIDATION_FAILED');
 ok(store,{type:'account.action',id,action:'archive'});ok(store,edit({name:'All',limit:1000,filter:{accounts:all,categories:all}}));
 const s=ok(store,del);assert.equal(s.accounts.some(a=>a.id===id),false);assert.equal(s.budgets.length,1);
});
test('DUC-9 approved AC-12/13: historical selected account reference remains until budget deletion',()=>{
 const {store,setDay}=fixture();const created=store.execute({type:'account.save',draft:{label:'Unused historical',type:'cash',openingBalance:0,icon:'Banknote',tone:'green',note:''}});assert.equal(created.ok,true);
 const id=created.accountId,del={type:'account.action',id,action:'delete'};
 ok(store,create('b1',{filter:{accounts:selected(id),categories:all}}));setDay('2027-01-02');ok(store,{type:'recurring.sync'});
 ok(store,edit({name:'All',limit:1000,filter:{accounts:all,categories:all}}));bad(store,del,'VALIDATION_FAILED');
 ok(store,remove());assert.equal(ok(store,del).accounts.some(a=>a.id===id),false);
});
test('DUC-9 schedule schema rejects malformed and noncanonical last periods',()=>{
 const {store}=fixture();const initial=ok(store,create());
 for(const schedule of [{cycle:'custom'},{cycle:'week',custom:{start:'2026-12-01',end:'2026-12-31'}},{cycle:'custom',custom:{start:'2026-12-31',end:'2026-12-01'}}])bad(store,reschedule(schedule),'INVALID_BODY');
 const invalid=structuredClone(initial);invalid.budgets[0].periods[0].end='2026-12-30';assert.equal(isLedgerSnapshot(invalid),false);
});
