import type { Transaction } from '@/types';

export type DayGroup = {
  occurredOn: string;
  totalCents: number;
  items: Transaction[];
};

/** Group transactions by occurred_on (newest day first). Spending totals ignore refunds? Include all. */
export function groupTransactionsByDay(transactions: Transaction[]): DayGroup[] {
  const map = new Map<string, Transaction[]>();

  for (const tx of transactions) {
    const list = map.get(tx.occurred_on) ?? [];
    list.push(tx);
    map.set(tx.occurred_on, list);
  }

  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([occurredOn, items]) => ({
      occurredOn,
      totalCents: items.reduce((sum, item) => sum + item.amount_cents, 0),
      items,
    }));
}
