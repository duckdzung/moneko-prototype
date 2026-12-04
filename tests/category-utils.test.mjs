import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCategories, siblings, isCategoryActive, normalizeCategoryName, validateCategoryPlacement, categoryMatches, compatibleCategory, resolveFeeCategory, DEFAULT_FEE_CATEGORY_ID } from '../.test-build/categories/category-utils.js';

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
