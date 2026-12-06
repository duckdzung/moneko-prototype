import test from 'node:test';
import assert from 'node:assert/strict';
import {reportRange,reportGranularity,reportBuckets,projectReports} from '../.test-build/domain/reports.js';
import {initialCategories} from '../.test-build/mocks/category-fixtures.js';
import {createMockLedgerStore} from '../.test-build/mocks/ledger-store.js';
const all={mode:'all'},selected=(...ids)=>({mode:'selected',ids});
const account=(id,openingBalance,archived=false)=>({id,label:id,openingBalance,archived,serial:1,type:'cash',icon:'Banknote',tone:'green',note:''});
const accounts=[account('a',1000),account('b',2000,true)];
const cats=initialCategories();
const row=(id,overrides={})=>({id,name:id,kind:'expense',account:'a',amount:-100,date:'2026-12-04',categoryId:'e011',icon:'Wallet',...overrides});
const rows=[row('before',{date:'2026-11-30'}),row('income',{kind:'income',amount:900,categoryId:'i011'}),row('direct',{categoryId:'e01',amount:-50}),row('child'),row('fee',{kind:'transfer',amount:300,source:'a',target:'b',fee:20,categoryId:undefined,feeCategoryId:'e101'}),row('adjust',{kind:'adjustment',amount:80,account:'b'}),row('future',{date:'2026-12-31',account:'b',amount:-40}),row('later',{date:'2027-01-01',amount:-10})];
const project=(scope=all,source=rows,categories=cats,period='month',custom)=>projectReports(accounts,source,categories,scope,period,'2026-12-04',custom);
test('DUC-10 AC-05/06: canonical calendar, inclusive custom lengths and clipped buckets',()=>{
 assert.deepEqual(reportRange('week','2027-01-01'),{start:'2026-12-28',end:'2027-01-03'});
 assert.equal(reportRange('month','2024-02-29').end,'2024-02-29');
 assert.equal(reportGranularity('year',reportRange('year','2026-12-04')),'month');
 for(const [end,expected] of [['2026-01-31','day'],['2026-02-01','month'],['2026-12-31','month'],['2027-01-01','year']])assert.equal(reportGranularity('custom',{start:'2026-01-01',end}),expected);
 assert.deepEqual(reportBuckets({start:'2024-01-20',end:'2024-03-03'},'month'),[{start:'2024-01-20',end:'2024-01-31'},{start:'2024-02-01',end:'2024-02-29'},{start:'2024-03-01',end:'2024-03-03'}]);
 assert.deepEqual(reportBuckets({start:'9999-12-31',end:'9999-12-31'},'day'),[{start:'9999-12-31',end:'9999-12-31'}]);
 assert.throws(()=>reportRange('custom','2026-12-04',{start:'2026-12-05',end:'2026-12-04'}),RangeError);
});
test('DUC-10 AC-01/08/09: income, expense, fee and future dates; adjustment and principal excluded',()=>{
 const p=project();
 assert.deepEqual([p.cashFlow.income,p.cashFlow.expense,p.cashFlow.net],[900,210,690]);
 assert.deepEqual(new Set(p.cashFlow.expenseIds),new Set(['direct','child','fee','future']));
 assert.deepEqual(p.cashFlow.incomeIds,['income']);
});
test('DUC-10 AC-05/08/10: fee source only; selected archived account retains history',()=>{
 const a=project(selected('a')),b=project(selected('b'));
 assert.deepEqual([a.cashFlow.income,a.cashFlow.expense],[900,170]);
 assert.deepEqual([b.cashFlow.income,b.cashFlow.expense],[0,40]);
 assert.equal(project(selected('a','b')).cashFlow.expense,project().cashFlow.expense);
 for(const scope of [selected(),selected('missing'),selected('a','a')])assert.throws(()=>project(scope),RangeError);
});
test('DUC-10 AC-02/07/08: root totals include direct and child without duplicate; fee separate',()=>{
 const p=project(),food=p.expenseCategories.find(x=>x.id==='e01');
 assert.equal(food.amount,190);
 assert.equal(food.children.reduce((s,g)=>s+g.amount,0),190);
 assert.deepEqual(new Set(food.children.flatMap(x=>x.transactionIds)),new Set(food.transactionIds));
 assert.equal(food.children.find(x=>x.id==='e01').amount,50);
 assert.equal(p.expenseCategories.reduce((s,g)=>s+g.amount,0),210);
 assert.equal(p.incomeCategories.reduce((s,g)=>s+g.amount,0),900);
});
test('DUC-10 AC-10/11: rename, reparent, archive, edit/delete recompute without mutating inputs',()=>{
 const changed=cats.map(c=>c.id==='e011'?{...c,parentId:'e10',value:'Mới',archived:true}:c);
 const p=project(all,rows,changed);
 assert.equal(p.expenseCategories.find(x=>x.id==='e01').amount,50);
 const moved=p.expenseCategories.find(x=>x.id==='e10').children.find(x=>x.id==='e011');
 assert.equal(moved.label,'Mới');assert.equal(moved.archived,true);assert.equal(moved.amount,140);
 assert.equal(project(all,rows.filter(r=>r.id!=='child')).cashFlow.expense,110);
 assert.equal(project(all,rows.map(r=>r.id==='child'?{...r,amount:-200}:r)).cashFlow.expense,310);
 assert.equal(project().cashFlow.expense,210);
});
test('DUC-10 AC-03/04/09/14: bucket and cumulative totals, opening and future distinction',()=>{
 const p=project();
 assert.equal(p.openingBalance,2900);assert.equal(p.closingBalance,3670);assert.equal(p.balanceToday,3710);assert.equal(p.currentBalance,3660);
 assert.equal(p.buckets.length,31);assert.equal(p.buckets[0].closingBalance,2900);
 const first=p.buckets.find(x=>x.start==='2026-12-04');
 assert.deepEqual([first.income,first.expense,first.openingBalance,first.closingBalance],[900,170,2900,3710]);
 assert.deepEqual(new Set(first.balanceIds),new Set(['income','direct','child','fee','adjust']));
 assert.equal(p.buckets.reduce((s,b)=>s+b.expense,0),p.cashFlow.expense);
 const a=project(selected('a')),b=project(selected('b'));
 assert.equal(a.closingBalance+b.closingBalance,p.closingBalance);
 assert.equal(a.buckets.find(x=>x.start==='2026-12-04').closingBalance,1330);
 assert.equal(b.buckets.find(x=>x.start==='2026-12-04').closingBalance,2380);
});
test('DUC-10 AC-12: drill-down IDs preserve selected account/range and correct contribution semantics',()=>{
 const source=project(selected('a')),target=project(selected('b'));
 const a=source.buckets.find(x=>x.start==='2026-12-04'),b=target.buckets.find(x=>x.start==='2026-12-04');
 assert.ok(a.expenseIds.includes('fee'));assert.ok(!b.expenseIds.includes('fee'));
 assert.ok(a.balanceIds.includes('fee')&&b.balanceIds.includes('fee')&&b.balanceIds.includes('adjust'));
 assert.ok(!a.balanceIds.includes('before')&&!b.balanceIds.includes('future'));
 const internal=row('internal',{kind:'transfer',amount:30,source:'a',target:'b',fee:0});
 assert.deepEqual(project(all,[internal]).buckets.flatMap(x=>x.balanceIds),[]);
});
test('DUC-10 AC-13: zero flow and flat nonzero opening balance; no accounts all returns zeros',()=>{
 const p=project(all,[]);
 assert.equal(p.cashFlow.net,0);assert.deepEqual(p.expenseCategories,[]);
 assert.ok(p.buckets.every(x=>x.openingBalance===3000&&x.closingBalance===3000&&x.balanceIds.length===0));
 const empty=projectReports([],[],[],all,'month','2026-12-04');
 assert.equal(empty.currentBalance,0);assert.equal(empty.closingBalance,0);
});
test('DUC-10: uncategorized contribution remains visible and precision guard rejects unsafe sums',()=>{
 const p=project(all,[row('missing',{categoryId:'not-found'})]);
 assert.equal(p.expenseCategories[0].id,null);assert.equal(p.expenseCategories[0].amount,100);
 assert.throws(()=>project(all,[row('unsafe',{kind:'income',amount:Number.MAX_SAFE_INTEGER})]),RangeError);
});
test('DUC-10 AC-11/14: confirmed mock ledger projection reconciles with authoritative balance and totals after mutations',()=>{
 const store=createMockLedgerStore(()=>Date.parse('2026-12-04T05:00:00Z'));
 const initial=store.read();
 const projectSnapshot=s=>projectReports(s.accounts,s.transactions,s.categories,all,'month',s.businessDay);
 const p=projectSnapshot(initial);
 assert.equal(p.currentBalance,Object.values(initial.balances).reduce((a,b)=>a+b,0));
 assert.equal(p.cashFlow.expense,600000);assert.equal(p.cashFlow.income,20000000);
 const result=store.execute({type:'transaction.save',id:'report-future',draft:{kind:'expense',amount:50000,account:'cash-1',target:'',category:'e011',date:'2026-12-31',fee:0,feeCategory:'',note:'Synthetic report test'}});
 assert.equal(result.ok,true);
 const after=projectSnapshot(result.data);
 assert.equal(after.cashFlow.expense,650000);assert.equal(after.balanceToday,p.balanceToday);assert.equal(after.currentBalance,p.currentBalance-50000);
 assert.equal(after.currentBalance,Object.values(result.data.balances).reduce((a,b)=>a+b,0));
});
