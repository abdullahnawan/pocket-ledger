import { projectionForMonth } from '@/features/budgets/dailySpend';
import type { Category, Transaction } from '@/types';

const tx = (day: number, cents: number, merchant: string, categoryId: string) =>
  ({
    occurred_on: `2026-03-${String(day).padStart(2, '0')}`,
    amount_cents: cents,
    merchant_raw: merchant,
    merchant_clean: null,
    category_id: categoryId,
  }) as Transaction;

it('counts a Housing bill once, using the category name', () => {
  const coffee = Array.from({ length: 10 }, (_, i) => tx(i + 1, 1000, 'tim hortons', 'food'));
  const result = projectionForMonth(
    [...coffee, tx(1, 150000, '123 main st', 'home')],
    [{ id: 'home', name: 'Housing' } as Category],
    '2026-03',
  );
  expect(result?.monthlyFixedCents).toBe(150000);
});
