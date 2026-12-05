import test from 'node:test';
import assert from 'node:assert/strict';
import {budgetPeriod,nextBudgetPeriod,budgetStatus,projectBudget,validateBudgetFilter} from '../.test-build/domain/budget.js';
import {businessDate} from '../.test-build/components/transactions/transaction-utils.js';
import {initialCategories} from '../.test-build/mocks/category-fixtures.js';
const categories=initialCategories();
const all={mode:'all'};
const selected=(...ids)=>({mode:'selected',ids});
const filter={accounts:all,categories:all};
const period={start:'2026-12-01',end:'2026-12-31'};
const row=(id,overrides={})=>({id,name:id,kind:'expense',account:'a',amount:-100,date:'2026-12-04',categoryId:'e011',icon:'Wallet',...overrides});
const transfer=row('t',{kind:'transfer',amount:1000,source:'a',target:'b',fee:20,categoryId:undefined,feeCategoryId:'e101'});

test('DUC-9 AC-03: Vietnam business date and canonical week/month/year boundaries',()=>{
  const today=businessDate(0,Date.parse('2026-12-06T17:00:00Z'));
  assert.equal(today,'2026-12-07');
  assert.deepEqual(budgetPeriod('week',today),{start:'2026-12-07',end:'2026-12-13'});
  assert.deepEqual(budgetPeriod('week','2027-01-01'),{start:'2026-12-28',end:'2027-01-03'});
  assert.deepEqual(budgetPeriod('month','2024-02-29'),{start:'2024-02-01',end:'2024-02-29'});
  assert.deepEqual(budgetPeriod('year',today),{start:'2026-01-01',end:'2026-12-31'});
});
test('DUC-9 AC-03: inclusive custom dates, same-day period and invalid dates',()=>{
  const same={start:'2026-12-04',end:'2026-12-04'};
  assert.deepEqual(budgetPeriod('custom','2026-12-05',same),same);
  for(const p of [undefined,{start:'2026-12-06',end:'2026-12-05'},{start:'2026-02-29',end:'2026-03-01'}])assert.throws(()=>budgetPeriod('custom','2026-12-05',p),RangeError);
  assert.throws(()=>budgetPeriod('month','2026-13-01'),RangeError);
});
test('DUC-9 AC-08 calendar component: next periods are adjacent without drift',()=>{
  assert.deepEqual(nextBudgetPeriod('week',{start:'2026-12-28',end:'2027-01-03'}),{start:'2027-01-04',end:'2027-01-10'});
  assert.deepEqual(nextBudgetPeriod('month',{start:'2024-01-01',end:'2024-01-31'}),{start:'2024-02-01',end:'2024-02-29'});
  assert.deepEqual(nextBudgetPeriod('year',{start:'2026-01-01',end:'2026-12-31'}),{start:'2027-01-01',end:'2027-12-31'});
  assert.throws(()=>nextBudgetPeriod('month',{start:'2026-12-02',end:'2026-12-31'}),RangeError);
});
test('DUC-9 AC-04/06: integer threshold boundaries and precise large VND comparisons',()=>{
  assert.equal(budgetStatus(79,100),'within');
  assert.equal(budgetStatus(80,100),'near');
  assert.equal(budgetStatus(99,100),'near');
  assert.equal(budgetStatus(100,100),'reached');
  assert.equal(budgetStatus(101,100),'exceeded');
  const limit=Number.MAX_SAFE_INTEGER;
  const boundary=Number((BigInt(limit)*4n+4n)/5n);
  assert.equal(budgetStatus(boundary-1,limit),'within');
  assert.equal(budgetStatus(boundary,limit),'near');
  assert.throws(()=>budgetStatus(1,0),RangeError);
});
test('DUC-9 AC-11: expense plus transfer fee only, inclusive transaction date including future',()=>{
  const rows=[row('before',{date:'2026-11-30'}),row('first',{date:period.start}),row('last',{date:period.end}),row('after',{date:'2027-01-01'}),transfer,row('income',{kind:'income',amount:900}),row('adjust',{kind:'adjustment',amount:-40})];
  const result=projectBudget(200,period,filter,rows,categories);
  assert.deepEqual({...result,percent:Math.round(result.percent)},{spent:220,remaining:0,exceeded:20,percent:110,status:'exceeded',transactionIds:['first','last','t']});
});
test('DUC-9 AC-02/11: account and category intersection, transfer fee source only',()=>{
  const rows=[row('a'),row('b',{account:'b'}),transfer];
  assert.equal(projectBudget(1000,period,{accounts:selected('a'),categories:selected('e01','e10')},rows,categories).spent,120);
  assert.equal(projectBudget(1000,period,{accounts:selected('b'),categories:selected('e10')},rows,categories).spent,0);
  assert.equal(projectBudget(1000,period,{accounts:selected('a','b'),categories:selected('e01')},rows,categories).spent,200);
});
test('DUC-9 AC-10: parent and child selections never double count; independent budgets overlap',()=>{
  const rows=[row('child'),row('parent',{categoryId:'e01'})];
  const parent={accounts:all,categories:selected('e01','e011')};
  assert.equal(projectBudget(500,period,parent,rows,categories).spent,200);
  assert.equal(projectBudget(300,period,{accounts:all,categories:selected('e011')},rows,categories).spent,100);
});
test('DUC-9 AC-05/13 projection: recalculate historical spend after edit/delete or reparent',()=>{
  const rows=[row('old')];
  const scoped={accounts:all,categories:selected('e01')};
  assert.equal(projectBudget(500,period,scoped,rows,categories).remaining,400);
  assert.equal(projectBudget(500,period,scoped,[{...rows[0],amount:-200}],categories).remaining,300);
  assert.equal(projectBudget(500,period,scoped,[],categories).spent,0);
  const moved=categories.map(c=>c.id==='e011'?{...c,parentId:'e10'}:c);
  assert.equal(projectBudget(500,period,scoped,rows,moved).spent,0);
  assert.equal(rows[0].amount,-100);
});
test('DUC-9 AC-02/12: all includes new IDs; archive does not remove historic contributions',()=>{
  const archived=categories.map(c=>c.id==='e011'?{...c,archived:true}:c);
  const rows=[row('history',{account:'archived'}),row('new',{account:'new',categoryId:'new-category'})];
  assert.equal(projectBudget(500,period,filter,rows,archived).spent,200);
  assert.equal(projectBudget(500,period,{accounts:selected('archived'),categories:selected('e01')},rows,archived).spent,100);
});
test('DUC-9 AC-01/04: reject empty explicit scope, invalid limit and unsafe totals',()=>{
  for(const ids of [[],[''],['a','a']])assert.notEqual(validateBudgetFilter({accounts:{mode:'selected',ids},categories:all}),'');
  assert.equal(validateBudgetFilter(filter),'');
  for(const limit of [0,-1,0.1,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>projectBudget(limit,period,filter,[],categories),RangeError);
  assert.throws(()=>projectBudget(100,period,filter,[row('large',{amount:-Number.MAX_SAFE_INTEGER}),row('extra')],categories),RangeError);
  assert.deepEqual(projectBudget(100,period,filter,[],categories),{spent:0,remaining:100,exceeded:0,percent:0,status:'within',transactionIds:[]});
});
