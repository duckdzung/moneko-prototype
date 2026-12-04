import test from 'node:test';
import assert from 'node:assert/strict';
import { amountDigits, formatDigits, money, signedMoney, prettyDate } from '../.test-build/shared/business/money.js';
import { allowDiscard } from '../.test-build/shared/business/discard.js';

test('DUC-18: VND normalization preserves existing digit, zero, paste and length semantics', () => {
  assert.equal(amountDigits(''), '');
  assert.equal(amountDigits('0'), '0');
  assert.equal(amountDigits('45.000 ₫'), '45000');
  assert.equal(amountDigits('001 234'), '001234');
  assert.equal(amountDigits('9007199254740992'), '9007199254740992');
  assert.equal(amountDigits('12345678901234567890',16), '1234567890123456');
  assert.equal(formatDigits('9007199254740991'), '9.007.199.254.740.991');
  assert.equal(formatDigits(''), '');
  assert.equal(money(45000), '45.000 ₫');
  assert.equal(signedMoney(-45000), '−45.000 ₫');
  assert.equal(signedMoney(0), '0 ₫');
  assert.equal(prettyDate('2026-12-04'), '04/12/2026');
  assert.equal(prettyDate(''), '—');
  assert.equal(Number.isSafeInteger(Number(amountDigits('9007199254740992'))), false);
});

test('DUC-18: discard confirmation is called only for dirty drafts', () => {
  let calls=0;
  const decline=()=>{calls++;return false;};
  assert.equal(allowDiscard('same','same',decline), true);
  assert.equal(calls,0);
  assert.equal(allowDiscard('edited','original',decline), false);
  assert.equal(calls,1);
  assert.equal(allowDiscard('edited','original',()=>true), true);
});
