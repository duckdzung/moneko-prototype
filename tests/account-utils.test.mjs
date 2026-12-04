import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAccountDirectory, rowKind, rowAccountEffect, calculateBalances, summarizeRows,
  safeLedger, belongsToAccount, hasAccountTransactions, ruleUsesAccount, isActiveAccount,
  rowAccountsActive, accountActionReason, adjustmentPreview
} from '../.test-build/components/accounts/account-utils.js';

const A = { value: 'a', serial: 1, label: 'Cash', type: 'cash', openingBalance: 1_000_000 };
const B = { value: 'b', serial: 2, label: 'Bank', type: 'bank', openingBalance: 0 };
const accounts = [A, B];
const expense = (amount) => ({ kind: 'expense', account: 'a', amount: -amount });
const income = (amount) => ({ kind: 'income', account: 'a', amount });
const transfer = (amount, fee = 0) => ({ kind: 'transfer', account: 'a', source: 'a', target: 'b', amount, fee });
const adjustment = (amount) => ({ kind: 'adjustment', account: 'a', amount });
const rule = (status = 'active') => ({ kind: 'transfer', account: 'a', target: 'b', status });

test('AC-01/02: duplicate names distinguish IDs, including case and NFC normalization', () => {
  const list = [{ ...A, label: 'Ví' }, { ...B, label: 'VI\u0301', archived: true }];
  const d = getAccountDirectory(list);
  assert.equal(d.accountLabel('a'), 'Ví · #1');
  assert.equal(d.accountLabel('b'), 'VI\u0301 · #2 · Đã lưu trữ');
  assert.deepEqual(d.accountOptions.map(a => a.value), ['a']);
  assert.deepEqual(d.allAccountOptions.map(a => a.value), ['a', 'b']);
  assert.equal(d.accountLabel('missing'), '—');
});
test('AC-02: renamed account preserves balance and history by ID', () => {
  const renamed = [{ ...A, label: 'New cash', type: 'ewallet' }, B];
  assert.equal(getAccountDirectory(renamed).accountLabel('a'), 'New cash');
  assert.deepEqual(calculateBalances([expense(100_000)], renamed), { a: 900_000, b: 0 });
});
test('AC-03: expense add/edit/delete recomputes from opening balance', () => {
  assert.equal(calculateBalances([expense(100_000)], accounts).a, 900_000);
  assert.equal(calculateBalances([expense(150_000)], accounts).a, 850_000);
  assert.equal(calculateBalances([], accounts).a, 1_000_000);
});
test('AC-03: income add/edit/delete recomputes balances', () => {
  assert.equal(calculateBalances([income(100_000)], accounts).a, 1_100_000);
  assert.equal(calculateBalances([income(150_000)], accounts).a, 1_150_000);
  assert.equal(calculateBalances([], accounts).a, 1_000_000);
});
test('AC-04: negative balance is permitted and exact', () => {
  const rows = [expense(1_200_000)];
  assert.equal(safeLedger(rows, accounts), true);
  assert.equal(calculateBalances(rows, accounts).a, -200_000);
});
test('AC-05: opening balance locks for both transfer sides and adjustments', () => {
  assert.equal(hasAccountTransactions([], 'a'), false);
  assert.equal(hasAccountTransactions([transfer(1)], 'a'), true);
  assert.equal(hasAccountTransactions([transfer(1)], 'b'), true);
  assert.equal(hasAccountTransactions([adjustment(-1)], 'a'), true);
});
test('AC-06: deletion rejects history and recurring references, allows unused nonzero account', () => {
  assert.equal(accountActionReason('delete', 'a', 1_000_000, [], []), '');
  assert.notEqual(accountActionReason('delete', 'b', 1, [transfer(1)], []), '');
  assert.notEqual(accountActionReason('delete', 'b', 0, [], [rule('paused')]), '');
  assert.notEqual(accountActionReason('delete', 'b', 0, [], [rule('ended')]), '');
});
test('AC-07: archive requires zero and no active rule on either side', () => {
  for (const balance of [-1, 1]) assert.notEqual(accountActionReason('archive', 'a', balance, [], []), '');
  for (const id of ['a', 'b']) assert.notEqual(accountActionReason('archive', id, 0, [], [rule()]), '');
  assert.equal(accountActionReason('archive', 'b', 0, [], [rule('paused')]), '');
  assert.equal(accountActionReason('archive', 'b', 0, [transfer(1)], []), '');
  assert.equal(ruleUsesAccount({ ...rule(), kind: 'expense' }, 'b'), false);
});
test('AC-08: archive keeps balances and summaries but blocks linked transaction writes', () => {
  const rows = [transfer(100_000, 1_000), expense(10), adjustment(-10)];
  const archived = [A, { ...B, archived: true }];
  assert.deepEqual(calculateBalances(rows, archived), calculateBalances(rows, accounts));
  assert.deepEqual(summarizeRows(rows), { income: 0, expense: 1_010 });
  assert.equal(rowAccountsActive(rows[0], archived), false);
  assert.equal(rowAccountsActive(rows[1], archived), true);
  assert.equal(rowAccountsActive(rows[2], [{ ...A, archived: true }, B]), false);
  assert.equal(isActiveAccount(archived, 'missing'), false);
});
test('AC-09: restore re-enables the same ID and linked transactions', () => {
  const archived = [A, { ...B, archived: true }];
  const restored = archived.map(a => a.value === 'b' ? { ...a, archived: false } : a);
  assert.equal(isActiveAccount(restored, 'b'), true);
  assert.equal(rowAccountsActive(transfer(1), restored), true);
  assert.equal(accountActionReason('restore', 'b', 0, [], [rule('paused')]), '');
});
test('AC-10: adjustment preview handles positive, negative, zero and invalid input', () => {
  assert.deepEqual(adjustmentPreview(1_000_000, 800_000), { delta: -200_000, resultingBalance: 800_000, valid: true });
  assert.deepEqual(adjustmentPreview(1_000_000, 1_100_000), { delta: 100_000, resultingBalance: 1_100_000, valid: true });
  assert.equal(adjustmentPreview(1_000_000, 1_000_000).delta, 0);
  assert.equal(adjustmentPreview(1_000_000, -200_000).resultingBalance, -200_000);
  assert.equal(adjustmentPreview(0, NaN).valid, false);
});
test('AC-10: editing old adjustment preserves later transactions and excludes delta from summary', () => {
  const rows = [adjustment(-200_000), expense(100_000)];
  const before = calculateBalances(rows, accounts).a;
  assert.equal(before, 700_000);
  assert.deepEqual(adjustmentPreview(before, -100_000, -200_000), { delta: -100_000, resultingBalance: 800_000, valid: true });
  assert.equal(calculateBalances([adjustment(-100_000), expense(100_000)], accounts).a, 800_000);
  assert.equal(calculateBalances([expense(100_000)], accounts).a, 900_000);
  assert.deepEqual(summarizeRows(rows), { income: 0, expense: 100_000 });
});
test('AC-11: transfer principal nets to zero; only fee reduces total and counts as expense', () => {
  const row = transfer(100_000, 1_000);
  assert.equal(rowAccountEffect(row, 'a'), -101_000);
  assert.equal(rowAccountEffect(row, 'b'), 100_000);
  assert.deepEqual(calculateBalances([row], accounts), { a: 899_000, b: 100_000 });
  assert.deepEqual(summarizeRows([row]), { income: 0, expense: 1_000 });
  assert.deepEqual(summarizeRows([row], () => false), { income: 0, expense: 0 });
  assert.equal(belongsToAccount(row, 'b'), true);
  assert.equal(rowKind(row), 'transfer');
});
test('AC-12: edit and delete transfer replace both sides and fee', () => {
  assert.deepEqual(calculateBalances([transfer(200_000, 2_000)], accounts), { a: 798_000, b: 200_000 });
  assert.deepEqual(summarizeRows([transfer(200_000, 2_000)]), { income: 0, expense: 2_000 });
  assert.deepEqual(calculateBalances([], accounts), { a: 1_000_000, b: 0 });
  assert.deepEqual(summarizeRows([]), { income: 0, expense: 0 });
});
test('precision: ledger accepts exact boundary and rejects aggregate overflow, including transfer legs', () => {
  const limit = Number.MAX_SAFE_INTEGER;
  assert.equal(safeLedger([], [{ openingBalance: limit }]), true);
  assert.equal(safeLedger([income(1)], [{ openingBalance: limit }]), false);
  assert.equal(safeLedger([transfer(Math.floor(limit / 2))], []), true);
  assert.equal(safeLedger([transfer(Math.floor(limit / 2) + 1)], []), false);
  assert.equal(safeLedger([income(0.5)], []), false);
  assert.equal(safeLedger([income(Infinity)], []), false);
});
