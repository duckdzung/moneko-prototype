import test from 'node:test';
import assert from 'node:assert/strict';
import {createBudgetSeries,advanceBudgetSeries,editActiveBudgetConfiguration,stopBudgetRepeat,projectBudgetSeries} from '../.test-build/domain/budget-lifecycle.js';
import {initialCategories} from '../.test-build/mocks/category-fixtures.js';
const all={mode:'all'},selected=(...ids)=>({mode:'selected',ids});
const draft={name:'Ăn uống',limit:1000,filter:{accounts:all,categories:selected('e01')},cycle:'month',repeating:true};
const create=(overrides={})=>createBudgetSeries('b1',{...draft,...overrides},'2026-12-15');
const row=(id,date,amount=-100,categoryId='e011')=>({id,name:id,kind:'expense',account:'a',amount,date,categoryId,icon:'Wallet'});
const categories=initialCategories();
test('DUC-9 AC-01/03: create mid-period; validate required name, safe VND, scope and custom repeat',()=>{
  const b=create();
  assert.deepEqual(b.periods,[{start:'2026-12-01',end:'2026-12-31',name:'Ăn uống',limit:1000,filter:draft.filter}]);
  for(const invalid of [{name:'  '},{limit:0},{limit:1.5},{filter:{accounts:selected(),categories:all}},{cycle:'custom',custom:{start:'2026-12-01',end:'2026-12-31'}},{custom:{start:'2026-12-01',end:'2026-12-31'}}])assert.throws(()=>create(invalid),RangeError);
});
test('DUC-9 AC-04: create mid-period counts existing and future-dated expenses in the whole period',()=>{
  const [p]=projectBudgetSeries(create(),'2026-12-15',[row('before-create','2026-12-02'),row('future','2026-12-30'),row('prior','2026-11-30')],categories);
  assert.equal(p.spent,200);assert.equal(p.remaining,800);assert.deepEqual(p.transactionIds,['before-create','future']);
});
test('DUC-9 AC-08: catch up missed months exactly once, without rollover or future periods',()=>{
  const initial=create(),advanced=advanceBudgetSeries(initial,'2027-03-01');
  assert.equal(initial.periods.length,1);
  assert.deepEqual(advanced.periods.map(p=>[p.start,p.end,p.limit]),[
    ['2026-12-01','2026-12-31',1000],['2027-01-01','2027-01-31',1000],['2027-02-01','2027-02-28',1000],['2027-03-01','2027-03-31',1000]
  ]);
  assert.equal(advanceBudgetSeries(advanced,'2027-03-20'),advanced);
  const views=projectBudgetSeries(advanced,'2027-03-01',[row('over','2026-12-31',-1300)],categories);
  assert.equal(views[0].exceeded,300);assert.equal(views[1].remaining,1000);assert.equal(views[3].phase,'current');
});
test('DUC-9 AC-08: weekly and yearly repeating series keep canonical calendar boundaries',()=>{
  assert.deepEqual(advanceBudgetSeries(create({cycle:'week'}),'2026-12-21').periods.map(p=>[p.start,p.end]),[['2026-12-14','2026-12-20'],['2026-12-21','2026-12-27']]);
  assert.deepEqual(advanceBudgetSeries(create({cycle:'year'}),'2027-01-01').periods.map(p=>[p.start,p.end]),[['2026-01-01','2026-12-31'],['2027-01-01','2027-12-31']]);
});
test('DUC-9 AC-07/13: current configuration edit preserves ended snapshots and updates future periods',()=>{
  const initial=create();
  const edited=editActiveBudgetConfiguration(initial,{name:'Đi lại',limit:2000,filter:{accounts:selected('a'),categories:selected('e03')}},'2027-01-05');
  const later=advanceBudgetSeries(edited,'2027-02-01');
  assert.deepEqual(later.periods[0],initial.periods[0]);
  assert.equal(later.periods[1].limit,2000);assert.equal(later.periods[2].name,'Đi lại');
  assert.deepEqual(later.periods[2].filter,{accounts:selected('a'),categories:selected('e03')});
  assert.equal(initial.periods.length,1);
  assert.throws(()=>editActiveBudgetConfiguration(initial,{...draft,limit:0},'2027-01-05'),RangeError);
});
test('DUC-9 AC-09: stop repeat retains elapsed and current period, never opens a later period',()=>{
  const stopped=stopBudgetRepeat(create(),'2027-01-05');
  assert.equal(stopped.repeating,false);assert.equal(stopped.periods.length,2);
  assert.equal(advanceBudgetSeries(stopped,'2027-04-01'),stopped);
  assert.equal(stopBudgetRepeat(stopped,'2027-04-01'),stopped);
  assert.deepEqual(projectBudgetSeries(stopped,'2027-04-01',[],categories).map(p=>p.phase),['ended','ended']);
});
test('DUC-9 AC-03/09: custom and nonrepeating periods do not generate history automatically',()=>{
  const custom=create({cycle:'custom',repeating:false,custom:{start:'2027-01-03',end:'2027-01-10'}});
  assert.equal(projectBudgetSeries(custom,'2026-12-15',[],categories)[0].phase,'upcoming');
  assert.equal(projectBudgetSeries(custom,'2027-01-10',[],categories)[0].phase,'current');
  assert.equal(projectBudgetSeries(custom,'2027-01-11',[],categories)[0].phase,'ended');
  assert.equal(advanceBudgetSeries(custom,'2027-04-01'),custom);
  const once=create({repeating:false});assert.equal(advanceBudgetSeries(once,'2027-01-01'),once);
  assert.throws(()=>editActiveBudgetConfiguration(once,draft,'2027-01-01'),RangeError);
});
test('DUC-9 AC-05/13: ended configuration stays fixed while historic transaction edits and category moves recalculate spending',()=>{
  const advanced=advanceBudgetSeries(create(),'2027-01-01');
  const old=advanced.periods[0];
  const history=[row('old','2026-12-12')];
  assert.equal(projectBudgetSeries(advanced,'2027-01-01',history,categories)[0].spent,100);
  assert.equal(projectBudgetSeries(advanced,'2027-01-01',[{...history[0],amount:-500}],categories)[0].spent,500);
  assert.equal(projectBudgetSeries(advanced,'2027-01-01',[],categories)[0].spent,0);
  const moved=categories.map(c=>c.id==='e011'?{...c,parentId:'e10'}:c);
  assert.equal(projectBudgetSeries(advanced,'2027-01-01',history,moved)[0].spent,0);
  assert.deepEqual(advanced.periods[0],old);assert.equal(old.limit,1000);
});
test('DUC-9 configuration snapshots do not alias caller scope arrays or later periods',()=>{
  const ids=['e01'];
  const series=create({filter:{accounts:all,categories:selected(...ids)}});
  const supplied={name:'Test',limit:123,filter:{accounts:all,categories:{mode:'selected',ids}}};
  const edited=editActiveBudgetConfiguration(series,supplied,'2026-12-15');
  ids.push('e02');
  assert.deepEqual(edited.periods[0].filter.categories.ids,['e01']);
  const next=advanceBudgetSeries(edited,'2027-01-01');
  assert.notEqual(next.periods[0].filter.categories.ids,next.periods[1].filter.categories.ids);
});

test('DUC-9 approved schedule edit: current canonical calendar change recalculates usage, next period follows new cycle',()=>{
 const initial=create(),edited=editActiveBudgetConfiguration(initial,draft,'2026-12-15',{cycle:'week'});
 assert.deepEqual(edited.periods.map(p=>[p.start,p.end]),[['2026-12-14','2026-12-20']]);
 const next=advanceBudgetSeries(edited,'2026-12-21');assert.equal(next.periods[1].start,'2026-12-21');
 assert.equal(projectBudgetSeries(edited,'2026-12-15',[row('outside','2026-12-02'),row('inside','2026-12-16')],categories)[0].spent,100);
});
test('DUC-9 approved schedule edit: upcoming custom period editable, ended immutable, stopped repeat stays stopped',()=>{
 const upcoming=create({cycle:'custom',repeating:false,custom:{start:'2027-01-01',end:'2027-01-10'}});
 const edited=editActiveBudgetConfiguration(upcoming,draft,'2026-12-15',{cycle:'custom',custom:{start:'2027-01-02',end:'2027-01-12'}});
 assert.equal(edited.periods[0].start,'2027-01-02');assert.throws(()=>editActiveBudgetConfiguration(edited,draft,'2027-02-01'),RangeError);
 const stopped=stopBudgetRepeat(create(),'2026-12-15');
 const next=editActiveBudgetConfiguration(stopped,draft,'2026-12-15',{cycle:'week'});assert.equal(next.repeating,false);assert.equal(next.stopped,true);
});
