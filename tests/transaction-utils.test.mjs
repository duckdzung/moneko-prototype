import test from 'node:test';
import assert from 'node:assert/strict';
import { businessDate, validDate, sortTransactions, upsertTransaction, deleteTransaction, validateTransaction, validateLedgerUpdate, duplicateSelection, defaultAccount, recentCategoryIds, availableBeforeEdit, filterTransactions, feeMatches } from '../.test-build/components/transactions/transaction-utils.js';
import { initialCategories } from '../.test-build/components/categories/category-utils.js';
import { calculateBalances, summarizeRows } from '../.test-build/components/accounts/account-utils.js';

const cats=initialCategories();
const accounts=[{value:'a',openingBalance:1000},{value:'b',openingBalance:0},{value:'c',openingBalance:0,archived:true}];
const draft={kind:'expense',amount:'100',account:'a',target:'b',category:'e011',date:'2026-12-04',fee:'',feeCategory:'e101'};
const row=(id,overrides={})=>({id,kind:'expense',account:'a',amount:-100,date:'04/12/2026',categoryId:'e011',note:'Cà phê sáng',...overrides});
const filter={type:'all',accounts:[],category:'',range:false,from:'2026-12-01',to:'2026-12-31'};
const transfer=row('t',{kind:'transfer',amount:300,source:'a',target:'b',fee:20,categoryId:undefined,feeCategoryId:'e101'});

test('DUC-7 AC-01/02: amount and active account/category validation',()=>{
  assert.equal(validateTransaction(draft,accounts,cats),'');
  for(const amount of ['', '0','-1','1.5','1e3','9007199254740992'])assert.notEqual(validateTransaction({...draft,amount},accounts,cats),'');
  for(const account of ['', 'c','missing'])assert.notEqual(validateTransaction({...draft,account},accounts,cats),'');
  for(const category of ['', 'i011','missing'])assert.notEqual(validateTransaction({...draft,category},accounts,cats),'');
  assert.equal(validateTransaction({...draft,category:'e01'},accounts,cats),'');
  assert.equal(validateTransaction({...draft,kind:'income',category:'i011'},accounts,cats),'');
});
test('DUC-7 AC-02/11: distinct active transfer accounts and exact integer fee',()=>{
  const t={...draft,kind:'transfer',category:'',fee:'20'};
  assert.equal(validateTransaction(t,accounts,cats),'');
  for(const target of ['a','c',''])assert.notEqual(validateTransaction({...t,target},accounts,cats),'');
  for(const fee of ['-1','1.5','9007199254740991'])assert.notEqual(validateTransaction({...t,fee},accounts,cats),'');
  assert.notEqual(validateTransaction({...t,feeCategory:'i011'},accounts,cats),'');
  assert.equal(validateTransaction({...t,fee:'0',feeCategory:''},accounts,cats),'');
});
test('DUC-7 AC-06: business zone date and real calendar validation',()=>{
  const t=Date.parse('2026-12-03T17:00:00Z');
  assert.equal(businessDate(0,t),'2026-12-04');
  assert.equal(businessDate(-1,t),'2026-12-03');
  for(const date of ['2024-02-29','2026-12-04','2027-01-01'])assert.equal(validateTransaction({...draft,date},accounts,cats),'');
  for(const date of ['','2026-02-29','2026-04-31','2026-13-01','2026-1-01','0000-01-01'])assert.equal(validDate(date),false);
});
test('DUC-7 AC-03/05: stable identity and duplicate with identical data',()=>{
  const a=row('a'),b=row('b');
  assert.equal(upsertTransaction([a],a),null);
  const added=upsertTransaction([a],b);
  assert.equal(added.length,2);
  const edited=upsertTransaction(added,{...a,amount:-250},'a');
  assert.equal(edited.find(r=>r.id==='a').amount,-250);
  assert.equal(edited.find(r=>r.id==='b').amount,-100);
  assert.equal(upsertTransaction(edited,{...a,id:'wrong'},'a'),null);
  assert.equal(upsertTransaction(edited,row('gone'),'gone'),null);
  assert.deepEqual(deleteTransaction(edited,'a'),[b]);
  assert.equal(a.amount,-100);
});
test('DUC-7 AC-03: edit type/account reverses previous effects, deletion restores balances',()=>{
  const a=row('a'),initial=calculateBalances([],accounts);
  const created=validateLedgerUpdate([],a,accounts).rows;
  assert.equal(calculateBalances(created,accounts).a,900);
  const edited=validateLedgerUpdate(created,{...a,kind:'income',account:'b',amount:300,categoryId:'i011'},accounts,'a').rows;
  assert.deepEqual(calculateBalances(edited,accounts),{a:1000,b:300,c:0});
  assert.deepEqual(calculateBalances(deleteTransaction(edited,'a'),accounts),initial);
});
test('DUC-7 AC-03: transfer edit and removal include fee exactly once',()=>{
  const created=validateLedgerUpdate([],transfer,accounts).rows;
  assert.deepEqual(calculateBalances(created,accounts),{a:680,b:300,c:0});
  assert.deepEqual(summarizeRows(created),{income:0,expense:20});
  const edited=validateLedgerUpdate(created,{...transfer,amount:400,fee:25},accounts,'t').rows;
  assert.deepEqual(calculateBalances(edited,accounts),{a:575,b:400,c:0});
  assert.deepEqual(summarizeRows(edited),{income:0,expense:25});
  assert.deepEqual(calculateBalances(deleteTransaction(edited,'t'),accounts),calculateBalances([],accounts));
});
test('DUC-7 AC-07: insufficient funds is not validation failure; exposure is bounded',()=>{
  assert.equal(validateTransaction({...draft,amount:'2000'},accounts,cats),'');
  assert.equal(availableBeforeEdit(900,'a',row('a')),1000);
  assert.equal(availableBeforeEdit(300,'b',transfer),0);
  assert.equal(calculateBalances(validateLedgerUpdate([],row('negative',{amount:-2000}),accounts).rows,accounts).a,-1000);
  assert.equal(validateLedgerUpdate([],row('huge',{amount:-Number.MAX_SAFE_INTEGER}),accounts).rows,null);
});
test('DUC-7 AC-04/10: type change requires new category; archived original category may be retained only on edit',()=>{
  const archived=cats.map(c=>c.id==='e011'?{...c,archived:true}:c);
  const original=row('a');
  assert.notEqual(validateTransaction(draft,accounts,archived),'');
  assert.equal(validateTransaction(draft,accounts,archived,original),'');
  assert.notEqual(validateTransaction({...draft,kind:'income'},accounts,archived,original),'');
  assert.equal(validateTransaction({...draft,kind:'income',category:'i011'},accounts,archived,original),'');
  assert.notEqual(validateTransaction({...draft,kind:'transfer'},accounts,cats,original),'');
  assert.notEqual(validateTransaction(draft,accounts,cats,{...original,account:'c'}),'');
});
test('DUC-7 AC-05/10: duplicate clears archived source, target and category independently',()=>{
  const archived=cats.map(c=>['e011','e101'].includes(c.id)?{...c,archived:true}:c);
  assert.deepEqual(duplicateSelection(row('a',{account:'c'}),accounts,archived),{account:'',target:'',category:'',feeCategory:''});
  assert.deepEqual(duplicateSelection({...transfer,target:'c'},accounts,archived),{account:'a',target:'',category:'',feeCategory:''});
  assert.equal(duplicateSelection({...transfer,source:'c',account:'c'},accounts,cats).target,'b');
});
test('DUC-12: default account and distinct recent order',()=>{
  assert.equal(defaultAccount(accounts,'b'),'b');
  assert.equal(defaultAccount(accounts,'c'),'a');
  assert.equal(defaultAccount(accounts,''),'a');
  assert.equal(defaultAccount([accounts[2]],'c'),'');
  assert.deepEqual(recentCategoryIds(['e011','e012','e03'],'e012'),['e012','e011','e03']);
});
test('DUC-7 AC-08/09: combined note/date/account/parent filters with chronological ordering',()=>{
  const a=row('a'),b=row('b',{date:'01/12/2026',categoryId:'e012'}),c=row('c',{date:'05/12/2026',account:'b'}),d=row('d',{date:'02/01/2027'}),e=row('e',{note:'Khác'});
  assert.deepEqual(sortTransactions([a,b,c,d]).map(r=>r.id),['d','c','a','b']);
  assert.deepEqual(filterTransactions([a,b,c,d,e],'2026-12','ca phe',{...filter,accounts:['a'],category:'e01'},cats).map(r=>r.id),['a','b']);
  assert.deepEqual(filterTransactions([a,b,c,d],'2026-12','',{...filter,range:true,from:'2026-12-04',to:'2027-01-02'},cats).map(r=>r.id),['d','c','a']);
  assert.equal(filterTransactions([a],'2026-12','',{...filter,range:true,from:'2026-12-31',to:'2026-12-01'},cats).length,0);
});
test('DUC-7 AC-11: transfer appears once, fee belongs to source only in combined filters',()=>{
  const r=[transfer,row('e')];
  const source={...filter,accounts:['a'],type:'expense',category:'e10'};
  const target={...filter,accounts:['b']};
  assert.deepEqual(filterTransactions(r,'2026-12','',source,cats).map(r=>r.id),['t']);
  assert.deepEqual(filterTransactions(r,'2026-12','',target,cats).map(r=>r.id),['t']);
  assert.equal(summarizeRows([transfer],x=>feeMatches(x,target,cats)).expense,0);
  assert.equal(summarizeRows([transfer],x=>feeMatches(x,source,cats)).expense,20);
  assert.equal(filterTransactions(r,'2026-12','',{...target,type:'expense'},cats).length,0);
  assert.equal(filterTransactions(r,'2026-12','',{...filter,accounts:['a','b']},cats).filter(x=>x.id==='t').length,1);
});
