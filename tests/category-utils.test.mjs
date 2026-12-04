import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCategories } from '../.test-build/mocks/category-fixtures.js';
import { siblings, isCategoryActive, normalizeCategoryName, validateCategoryPlacement, categoryMatches, compatibleCategory, resolveFeeCategory, DEFAULT_FEE_CATEGORY_ID } from '../.test-build/components/categories/category-utils.js';

test('DUC-6 AC-01: 48 unique stable seed IDs, 4 income and 10 expense roots', () => {
  const c = initialCategories();
  assert.equal(c.length, 48);
  assert.equal(new Set(c.map(x => x.id)).size, 48);
  assert.equal(siblings(c, 'income', null).length, 4);
  assert.equal(siblings(c, 'expense', null).length, 10);
  assert.equal(c.filter(x => x.type === 'income' && x.parentId !== null).length, 8);
  assert.equal(c.filter(x => x.type === 'expense' && x.parentId !== null).length, 26);
  assert.ok(c.every(x => isCategoryActive(c, x.id)));
  assert.deepEqual(initialCategories(), c);
});
test('AC-01: existing history and recurring references preserved', () => {
  const c = initialCategories();
  for (const id of ['e012','e011','e041','e03','i011','e021','e101','e043']) assert.ok(c.some(x => x.id === id));
  assert.equal(c.find(x => x.id === DEFAULT_FEE_CATEGORY_ID).value, 'Phí tài chính');
});
test('AC-02: only active root of same type is a valid parent', () => {
  const c = initialCategories();
  const candidate = { id: 'new', type: 'expense', parentId: 'e01', value: 'QA' };
  assert.equal(validateCategoryPlacement(c, candidate), '');
  for (const parentId of ['e011', 'i01', 'missing', 'new']) assert.notEqual(validateCategoryPlacement(c, { ...candidate, parentId }), '');
  assert.notEqual(validateCategoryPlacement(c.map(x => x.id === 'e01' ? { ...x, archived: true } : x), candidate), '');
  assert.notEqual(validateCategoryPlacement(c, { id: 'e01', type: 'expense', parentId: 'e02', value: 'Ăn uống' }), '');
});
test('AC-03: order is derived among siblings without mutating source', () => {
  const c = initialCategories();
  const reordered = c.map(x => x.id === 'e012' ? { ...x, order: -1 } : x);
  assert.deepEqual(siblings(reordered, 'expense', 'e01').map(x => x.id), ['e012','e011','e013']);
  assert.deepEqual(siblings(c, 'expense', 'e01').map(x => x.id), ['e011','e012','e013']);
});
test('AC-04: duplicate normalization includes archived and preserves Vietnamese accents', () => {
  const c = initialCategories().map(x => x.id === 'e011' ? { ...x, archived: true } : x);
  const candidate = { id: 'new', type: 'expense', parentId: 'e01', value: ' BỮA ĂN '.normalize('NFD') };
  assert.equal(normalizeCategoryName(candidate.value), 'bữa ăn');
  assert.notEqual(validateCategoryPlacement(c, candidate), '');
  assert.equal(validateCategoryPlacement(c, { ...candidate, parentId: 'e02' }), '');
  assert.equal(validateCategoryPlacement(c, { ...candidate, value: 'Bua an' }), '');
  assert.notEqual(validateCategoryPlacement(c, { ...candidate, value: '   ' }), '');
});
test('AC-05/08/11: parent selection includes direct and current children once', () => {
  const c = initialCategories();
  assert.ok(categoryMatches(c, 'e01', 'e01'));
  assert.ok(categoryMatches(c, 'e011', 'e01'));
  assert.equal(categoryMatches(c, 'e011', 'e02'), false);
  const moved = c.map(x => x.id === 'e011' ? { ...x, parentId: 'e02' } : x);
  assert.equal(categoryMatches(moved, 'e011', 'e01'), false);
  assert.ok(categoryMatches(moved, 'e011', 'e02'));
  assert.ok(categoryMatches(moved, 'e011', 'e011'));
});
test('AC-06: inherited archive restores only children not directly archived', () => {
  const c = initialCategories().map(x => x.id === 'e013' ? { ...x, archived: true } : x);
  const archived = c.map(x => x.id === 'e01' ? { ...x, archived: true } : x);
  assert.equal(isCategoryActive(archived, 'e011'), false);
  assert.equal(isCategoryActive(archived, 'e013'), false);
  const restored = archived.map(x => x.id === 'e01' ? { ...x, archived: false } : x);
  assert.ok(isCategoryActive(restored, 'e011'));
  assert.equal(isCategoryActive(restored, 'e013'), false);
  assert.ok(categoryMatches(archived, 'e011', 'e01'));
});
test('AC-09: type compatibility uses actual type instead of ID prefix', () => {
  const c = initialCategories().map(x => x.id === 'e01' || x.parentId === 'e01' ? { ...x, type: 'income' } : x);
  assert.ok(compatibleCategory(c, 'e011', 'income'));
  assert.equal(compatibleCategory(c, 'e011', 'expense'), false);
  assert.equal(compatibleCategory(c, 'missing', 'income'), false);
});
test('AC-12: fee resolution requires active expense; never silently substitutes', () => {
  const c = initialCategories();
  assert.equal(resolveFeeCategory(c, DEFAULT_FEE_CATEGORY_ID), 'e101');
  assert.equal(resolveFeeCategory(c.map(x => x.id === 'e10' ? { ...x, archived: true } : x), 'e101'), undefined);
  assert.equal(resolveFeeCategory(c.filter(x => x.id !== 'e101'), 'e101'), undefined);
  assert.equal(resolveFeeCategory(c, 'i011'), undefined);
  assert.equal(resolveFeeCategory(c, 'e011'), 'e011');
});

import { applyCategoryChange, categoryReferences, categoryHasReferences, categoryArchiveBlockers, canUseCategory } from '../.test-build/components/categories/category-utils.js';

const apply = (categories, change, refs = []) => {
  const result = applyCategoryChange(categories,change,refs);
  assert.equal(result.error,'');
  return result.categories;
};
const rejected = (categories,change,refs=[]) => {
  const result=applyCategoryChange(categories,change,refs);
  assert.notEqual(result.error,'');
  assert.equal(result.categories,categories);
};
const get = (categories,id) => categories.find(c=>c.id===id);
test('create and edit persist stable ID, trim names, assign sibling order and reject duplicates',()=>{
  const seed=initialCategories();
  const record={...get(seed,'e011'),id:'qa',value:'  QA  '};
  const created=apply(seed,{action:'save',record});
  assert.equal(get(created,'qa').value,'QA');
  assert.equal(get(created,'qa').order,3);
  rejected(created,{action:'save',record:{...record,id:'another',value:'qa'}});
  const edited=apply(created,{action:'save',record:{...get(created,'qa'),value:'New QA',icon:'Coffee',tone:'blue'}});
  assert.equal(get(edited,'qa').value,'New QA');
  assert.equal(get(edited,'qa').icon,'Coffee');
  assert.equal(get(edited,'qa').tone,'blue');
});
test('type change preserves group IDs and rejects transaction, recurring and budget references',()=>{
  const c=initialCategories(),record={...get(c,'e01'),type:'income'};
  const refs=categoryReferences([{kind:'expense',categoryId:'e011'}],[]);
  assert.ok(categoryHasReferences(c,'e01',refs));
  rejected(c,{action:'save',record},refs);
  rejected(c,{action:'save',record:{...get(c,'e011'),type:'income'}});
  const moved=apply(c,{action:'save',record});
  assert.ok(moved.filter(x=>x.id==='e01'||x.parentId==='e01').every(x=>x.type==='income'));
  assert.equal(moved.length,c.length);
  rejected(c,{action:'save',record},categoryReferences([],[],[{name:'QA',active:false,allCategories:false,categoryIds:['e011']}]));
});
test('move same type only, collision guard includes archive and historical match follows current hierarchy',()=>{
  const c=initialCategories();
  rejected(c,{action:'move',id:'e011',parentId:'i01'});
  rejected(c,{action:'move',id:'e011',parentId:'e021'});
  const duplicate=apply(c,{action:'save',record:{...get(c,'e011'),id:'qa',parentId:'e02'}});
  rejected(duplicate,{action:'move',id:'e011',parentId:'e02'});
  const moved=apply(c,{action:'move',id:'e011',parentId:'e02'});
  assert.equal(get(moved,'e011').parentId,'e02');
  assert.ok(categoryMatches(moved,'e011','e02'));
  assert.equal(categoryMatches(moved,'e011','e01'),false);
});
test('reorder only active siblings and preserves archived positions',()=>{
  const c=apply(initialCategories(),{action:'archive',id:'e012'});
  const next=apply(c,{action:'reorder',id:'e013',targetId:'e011'});
  assert.deepEqual(siblings(next,'expense','e01').map(x=>x.id),['e013','e012','e011']);
  rejected(next,{action:'reorder',id:'e011',targetId:'e021'});
  rejected(next,{action:'reorder',id:'e011',targetId:'e012'});
});
test('archive blocks active recurring and scoped budgets; all-categories budget exempt',()=>{
  const c=initialCategories();
  const rules=[{id:'rule',kind:'transfer',category:'',feeCategory:'e101',fee:'100',status:'active',note:'QA transfer'}];
  const refs=categoryReferences([],rules,[{name:'All',active:true,allCategories:true,categoryIds:[]},{name:'Food',active:true,allCategories:false,categoryIds:['e011']}]);
  assert.deepEqual(categoryArchiveBlockers(c,'e10',refs),['Định kỳ: QA transfer']);
  rejected(c,{action:'archive',id:'e10'},refs);
  rejected(c,{action:'archive',id:'e01'},refs);
  const paused=categoryReferences([],rules.map(r=>({...r,status:'paused'})),[{name:'All',active:true,allCategories:true,categoryIds:[]}]);
  const archived=apply(c,{action:'archive',id:'e10'},paused);
  assert.equal(isCategoryActive(archived,'e101'),false);
  rejected(archived,{action:'delete',id:'e101'},paused);
});
test('archive/restore preserves separately archived child; parent required; reference guard prevents delete',()=>{
  let c=apply(initialCategories(),{action:'archive',id:'e013'});
  c=apply(c,{action:'archive',id:'e01'});
  rejected(c,{action:'restore',id:'e011'});
  c=apply(c,{action:'restore',id:'e01'});
  assert.equal(isCategoryActive(c,'e013'),false);
  assert.ok(isCategoryActive(c,'e011'));
  rejected(c,{action:'delete',id:'e01'});
  rejected(c,{action:'delete',id:'e011'},categoryReferences([{kind:'expense',categoryId:'e011'}],[]));
  const removed=apply(c,{action:'delete',id:'e013'});
  assert.equal(get(removed,'e013'),undefined);
});
test('archived original may be retained only for edit; duplicate/new/recurring reject; fee never auto substitutes',()=>{
  const c=apply(initialCategories(),{action:'archive',id:'e10'});
  assert.equal(canUseCategory(c,'e101','expense'),false);
  assert.equal(canUseCategory(c,'e101','expense','e101'),true);
  assert.equal(canUseCategory(c,'e101','income','e101'),false);
  assert.equal(resolveFeeCategory(c,'e101'),undefined);
  assert.equal(resolveFeeCategory(c,'e011'),'e011');
});
