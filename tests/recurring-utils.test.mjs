import test from 'node:test';
import assert from 'node:assert/strict';
import { occurrence, nextOnOrAfter, nextAfter, planCreation, validateRule, applyRecurringAction, processRecurring, occurrenceId, OCCURRENCE_LIMIT } from '../.test-build/components/recurring/recurring-utils.js';
import { initialCategories } from '../.test-build/components/categories/category-utils.js';
import { calculateBalances, summarizeRows } from '../.test-build/components/accounts/account-utils.js';

const categories=initialCategories();
const accounts=[{value:'a',openingBalance:1000},{value:'b',openingBalance:0}];
const rule=(over={})=>({id:'r',kind:'expense',amount:'100',account:'a',target:'b',category:'e011',fee:'',feeCategory:'e101',note:'QA',interval:'1',unit:'month',start:'2026-12-04',end:'',status:'active',next:'',generated:[],...over});
const ctx=(today,over={})=>({today,accounts,categories,makeRow:(r,date,id)=>({id,date:date.split('-').reverse().join('/'),kind:r.kind,account:r.account,source:r.account,target:r.kind==='transfer'?r.target:undefined,amount:r.kind==='expense'?-Number(r.amount):Number(r.amount),fee:r.kind==='transfer'?Number(r.fee||0):0,categoryId:r.kind==='transfer'?undefined:r.category,feeCategoryId:r.feeCategory,note:r.note}),...over});
const empty=()=>({rows:[],rules:[]});
const create=(r,today,selected=[])=>applyRecurringAction(empty(),{type:'create',rule:r,selected},ctx(today));
const advance=(ledger,today,over={})=>processRecurring(ledger,ctx(today,over));
const act=(ledger,action,today,over={})=>applyRecurringAction(ledger,action,ctx(today,over));
const dates=l=>l.rules[0].generated.map(x=>x.date);

test('DUC-8 AC-02/06: month end and original anchor, including leap year',()=>{
  const r=rule({start:'2024-01-31'});
  assert.deepEqual([0,1,2,3].map(i=>occurrence(r,i)),['2024-01-31','2024-02-29','2024-03-31','2024-04-30']);
  assert.equal(occurrence(rule({start:'2026-01-31'}),1),'2026-02-28');
  assert.equal(occurrence(rule({start:'2024-01-31',interval:'2'}),1),'2024-03-31');
  assert.equal(nextAfter(r,'2024-02-29').date,'2024-03-31');
});
test('DUC-8 AC-02/06: annual February 29 anchor returns in next leap year',()=>{
  const r=rule({start:'2024-02-29',unit:'year'});
  assert.deepEqual([0,1,2,3,4].map(i=>occurrence(r,i)),['2024-02-29','2025-02-28','2026-02-28','2027-02-28','2028-02-29']);
});
test('DUC-8 AC-02: custom day/week and low Gregorian year',()=>{
  assert.equal(occurrence(rule({start:'2026-12-04',unit:'week',interval:'2'}),2),'2027-01-01');
  assert.equal(occurrence(rule({start:'2026-12-31',unit:'day',interval:'3'}),1),'2027-01-03');
  assert.equal(occurrence(rule({start:'0004-01-31'}),1),'0004-02-29');
  assert.equal(nextOnOrAfter(rule({start:'2000-01-01',unit:'day'}),'2026-12-04').date,'2026-12-04');
});
test('DUC-8 AC-03: invalid calendar/cycle/unit, end and transaction validation',()=>{
  for(const over of [{start:'2026-02-29'},{end:'2026-12-03'},{end:'2026-13-01'},{interval:'0'},{interval:'1.5'},{interval:'-1'},{unit:'hour'},{amount:'0'},{account:'missing'},{category:'i011'}])assert.notEqual(validateRule(rule(over),accounts,categories),'');
  assert.equal(validateRule(rule({end:'2026-12-04'}),accounts,categories),'');
});
test('DUC-8 AC-01/05: future, today, past with explicit selection and today always due',()=>{
  const future=create(rule({start:'2026-12-05'}),'2026-12-04');
  assert.equal(future.ledger.rows.length,0);assert.equal(future.ledger.rules[0].next,'2026-12-05');
  const today=create(rule(),'2026-12-04');
  assert.deepEqual(dates(today.ledger),['2026-12-04']);assert.equal(today.ledger.rows[0].id,occurrenceId('r','2026-12-04'));
  const past=rule({start:'2026-12-01',unit:'day'});
  assert.deepEqual(planCreation(past,'2026-12-04').past,['2026-12-01','2026-12-02','2026-12-03']);
  const result=create(past,'2026-12-04',['2026-12-02']);
  assert.deepEqual(dates(result.ledger),['2026-12-02','2026-12-04']);
  assert.deepEqual(dates(advance(result.ledger,'2026-12-05').ledger),['2026-12-02','2026-12-04','2026-12-05']);
  assert.notEqual(create(past,'2026-12-04',['2026-12-05']).error,'');
});
test('DUC-8 AC-01/04/13: income and transfer fee accounting, negative balance allowed',()=>{
  const income=create(rule({kind:'income',category:'i011',amount:'500'}),'2026-12-04').ledger;
  assert.deepEqual(calculateBalances(income.rows,accounts),{a:1500,b:0});
  const transfer=create(rule({kind:'transfer',amount:'2000',fee:'25'}),'2026-12-04').ledger;
  assert.deepEqual(calculateBalances(transfer.rows,accounts),{a:-1025,b:2000});
  assert.deepEqual(summarizeRows(transfer.rows),{income:0,expense:25});
});
test('DUC-8 AC-04/08/09/10: catch-up active due dates, inclusive end and repeated tick',()=>{
  const initial=create(rule({start:'2026-12-05',end:'2026-12-07',unit:'day'}),'2026-12-04').ledger;
  const result=advance(initial,'2026-12-07');assert.equal(result.errors.length,0);
  assert.deepEqual(dates(result.ledger),['2026-12-05','2026-12-06','2026-12-07']);
  assert.equal(result.ledger.rules[0].status,'ended');assert.equal(result.ledger.rules[0].next,'');
  assert.equal(advance(result.ledger,'2026-12-08').ledger,result.ledger);
  assert.equal(new Set(result.ledger.rows.map(r=>r.id)).size,3);
});
test('DUC-8 AC-08: pause settles due first, resume skips paused periods including today',()=>{
  let l=create(rule({start:'2026-12-05',unit:'day'}),'2026-12-04').ledger;
  l=act(l,{type:'pause',id:'r'},'2026-12-06').ledger;
  assert.deepEqual(dates(l),['2026-12-05','2026-12-06']);assert.equal(l.rules[0].status,'paused');
  assert.equal(advance(l,'2026-12-09').ledger,l);
  l=act(l,{type:'resume',id:'r'},'2026-12-09').ledger;
  assert.equal(l.rules[0].next,'2026-12-10');
  l=advance(l,'2026-12-10').ledger;
  assert.deepEqual(dates(l),['2026-12-05','2026-12-06','2026-12-10']);
});
test('DUC-8 AC-08: paused rule expires automatically; no skipped-period generation',()=>{
  let l=create(rule({start:'2026-12-05',end:'2026-12-07',unit:'day'}),'2026-12-04').ledger;
  l=act(l,{type:'pause',id:'r'},'2026-12-04').ledger;
  l=advance(l,'2026-12-08').ledger;
  assert.equal(l.rules[0].status,'ended');assert.equal(l.rows.length,0);
  assert.notEqual(act(l,{type:'resume',id:'r'},'2026-12-08').error,'');
});
test('DUC-8 AC-07: active edit settles old due amounts, new schedule strictly after today',()=>{
  let l=create(rule({start:'2026-12-05',unit:'day'}),'2026-12-04').ledger;
  const result=act(l,{type:'edit',rule:{...l.rules[0],amount:'250',interval:'2'}},'2026-12-06');
  assert.equal(result.error,'');l=result.ledger;
  assert.deepEqual(l.rows.map(r=>r.amount),[-100,-100]);assert.equal(l.rules[0].next,'2026-12-07');
  l=advance(l,'2026-12-07').ledger;
  assert.equal(l.rows[0].amount,-250);assert.equal(l.rows.length,3);
});
test('DUC-8 AC-07/08: paused edit retains paused status and preserves occurrence history',()=>{
  let l=create(rule({unit:'day'}),'2026-12-04').ledger;
  l=act(l,{type:'pause',id:'r'},'2026-12-04').ledger;
  l=act(l,{type:'edit',rule:{...l.rules[0],amount:'200',start:'2026-12-01'}},'2026-12-07').ledger;
  assert.equal(l.rules[0].status,'paused');assert.deepEqual(dates(l),['2026-12-04']);
  assert.equal(l.rows.length,1);
});
test('DUC-8 AC-10/11: journal survives edit/delete and replay of same occurrence',()=>{
  let l=create(rule({unit:'day'}),'2026-12-04').ledger;
  const id=l.rows[0].id;
  l={...l,rows:[{...l.rows[0],date:'01/12/2026',amount:-999}]};
  l=advance(l,'2026-12-05').ledger;
  assert.equal(l.rows.find(x=>x.id===id).amount,-999);
  l={...l,rows:l.rows.filter(x=>x.id!==id),rules:[{...l.rules[0],next:'2026-12-04'}]};
  l=advance(l,'2026-12-05').ledger;
  assert.equal(l.rows.length,1);assert.deepEqual(dates(l),['2026-12-04','2026-12-05']);assert.equal(l.rules[0].generated[0].transactionId,id);
});
test('DUC-8 AC-12: deleting rule preserves all generated rows',()=>{
  const l=create(rule(),'2026-12-04').ledger;
  const result=act(l,{type:'delete',id:'r'},'2026-12-05');
  assert.deepEqual(result.ledger.rows,l.rows);assert.deepEqual(result.ledger.rules,[]);
  assert.equal(advance(result.ledger,'2027-01-04').ledger,result.ledger);
});
test('DUC-8 AC-13: archived dependencies block resume and due generation without cursor loss',()=>{
  let l=create(rule({start:'2026-12-05'}),'2026-12-04').ledger;
  const archived=accounts.map(a=>a.value==='a'?{...a,archived:true}:a);
  const failed=advance(l,'2026-12-05',{accounts:archived});
  assert.equal(failed.ledger,l);assert.equal(failed.errors.length,1);
  l=act(l,{type:'pause',id:'r'},'2026-12-04').ledger;
  assert.notEqual(act(l,{type:'resume',id:'r'},'2026-12-04',{accounts:archived}).error,'');
  const archivedCats=categories.map(c=>c.id==='e011'?{...c,archived:true}:c);
  assert.notEqual(act(l,{type:'resume',id:'r'},'2026-12-04',{categories:archivedCats}).error,'');
});
test('DUC-8 AC-04/09: failed exposure check atomic; retry after correction succeeds',()=>{
  const l=create(rule({start:'2026-12-05',unit:'day',amount:String(Number.MAX_SAFE_INTEGER-1000)}),'2026-12-04').ledger;
  const failed=advance(l,'2026-12-06');
  assert.equal(failed.ledger,l);assert.equal(failed.errors.length,1);
  const one=advance(l,'2026-12-05');
  assert.equal(one.ledger.rows.length,1);assert.equal(one.ledger.rules[0].next,'2026-12-06');
  const freed={...one.ledger,rows:[]};
  assert.equal(advance(freed,'2026-12-06').ledger.rows.length,1);
  assert.equal(act(l,{type:'edit',rule:{...l.rules[0],amount:'10'}},'2026-12-06').ledger,l);
  assert.equal(act(l,{type:'pause',id:'r'},'2026-12-06').ledger,l);
});
test('DUC-8: technical occurrence limit explicit, no silent end or partial commit',()=>{
  const r=rule({start:'2000-01-01',unit:'day'});
  assert.ok(OCCURRENCE_LIMIT>0);assert.notEqual(planCreation(r,'2026-12-04').error,'');
  const l=create(r,'2000-01-01').ledger;
  const result=advance(l,'2026-12-04');
  assert.equal(result.ledger,l);assert.equal(result.errors.length,1);assert.equal(l.rules[0].status,'active');
});
test('DUC-8: independent rule failures do not block other valid rules',()=>{
  const a=create(rule({start:'2026-12-05'}),'2026-12-04').ledger.rules[0];
  const b=create(rule({id:'b',account:'b',start:'2026-12-05'}),'2026-12-04').ledger.rules[0];
  const result=advance({rows:[],rules:[a,b]},'2026-12-05',{accounts:accounts.map(x=>x.value==='a'?{...x,archived:true}:x)});
  assert.deepEqual(result.errors.map(x=>x.id),['r']);assert.equal(result.ledger.rows.length,1);assert.equal(result.ledger.rows[0].id,occurrenceId('b','2026-12-05'));
});
