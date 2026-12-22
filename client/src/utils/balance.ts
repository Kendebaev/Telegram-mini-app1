import type { Transaction } from '../types/models';

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Reads an amount the way people type it: "1 235 290,50", "-300", "1200.5". */
export function parseAmountInput(text: string): number | null {
  const clean = text
    .replace(/[\s\u00a0\u202f']/g, '')
    .replace(/[−–]/g, '-')
    .replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  const value = Number(clean);
  return Number.isFinite(value) ? round2(value) : null;
}

/** Three step sizes that suit the size of the balance, e.g. 1 000 / 10 000 / 100 000 for a million. */
export function balanceSteps(balance: number): [number, number, number] {
  const magnitude = Math.floor(Math.log10(Math.max(Math.abs(balance), 1000)));
  const top = 10 ** (magnitude - 1);
  return [top / 100 >= 1 ? top / 100 : 1, top / 10 >= 1 ? top / 10 : 10, Math.max(top, 100)];
}

/**
 * The balance is always `starting balance + income − expenses`, so setting the whole
 * balance by hand means moving the starting point and leaving the history untouched.
 */
export function startingBalanceForTarget(target: number, transactions: Transaction[]): number {
  const net = transactions.reduce(
    (sum, tx) => sum + (tx.type === 'income' ? 1 : -1) * (Number(tx.amount) || 0),
    0,
  );
  return round2(target - net);
}
