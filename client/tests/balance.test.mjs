import test from 'node:test';
import assert from 'node:assert/strict';
import { balanceSteps, parseAmountInput, startingBalanceForTarget } from '../src/utils/balance.ts';

test('amounts are read with spaces, commas and minus signs', () => {
  assert.equal(parseAmountInput('1 235 290,50'), 1235290.5);
  assert.equal(parseAmountInput('1\u00a0200'), 1200);
  assert.equal(parseAmountInput('−300'), -300);
  assert.equal(parseAmountInput('0'), 0);
  assert.equal(parseAmountInput('12.345'), 12.35);
});

test('unreadable amounts are rejected instead of becoming zero', () => {
  for (const text of ['', '-', 'abc', '1.2.3', '1,234.50']) assert.equal(parseAmountInput(text), null);
});

test('setting the whole balance keeps history and hits the target exactly', () => {
  const history = [
    { type: 'income', amount: 1000.1 },
    { type: 'expense', amount: 250.35 },
    { type: 'expense', amount: 0.2 },
  ];
  const starting = startingBalanceForTarget(5000, history);
  assert.equal(starting, 4250.45);
  assert.equal(Math.round((starting + 1000.1 - 250.35 - 0.2) * 100) / 100, 5000);
  assert.equal(startingBalanceForTarget(-50, []), -50);
});

test('steps follow the size of the balance and always ascend', () => {
  assert.deepEqual(balanceSteps(1235290), [1000, 10000, 100000]);
  assert.deepEqual(balanceSteps(3308), [1, 10, 100]);
  assert.deepEqual(balanceSteps(0), [1, 10, 100]);
  assert.deepEqual(balanceSteps(-52000), [10, 100, 1000]);
});
