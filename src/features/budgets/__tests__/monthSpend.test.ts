import {
  addMonths,
  filterTransactionsInMonth,
  formatMonthLabel,
  monthKeyFromDate,
  summarizeMonthSpendByCategory,
} from '@/features/budgets/monthSpend';
import type { Category, Transaction } from '@/types';

function tx(
  partial: Pick<Transaction, 'id' | 'occurred_on' | 'amount_cents' | 'category_id'> &
    Partial<Transaction>,
): Transaction {
  return {
    merchant_raw: 'Store',
    merchant_clean: null,
    note: null,
    source: 'manual',
    import_id: null,
    plaid_transaction_id: null,
    dedupe_hash: partial.id,
    category_source: 'user',
    model_suggested_category_id: null,
    model_confidence: null,
    user_id: 'user-1',
    created_at: '2026-12-01T00:00:00Z',
    ...partial,
  };
}

const categories: Category[] = [
  {
    id: 'food',
    user_id: 'user-1',
    name: 'Food',
    color: '#22c55e',
    icon: 'food',
    is_archived: false,
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'transport',
    user_id: 'user-1',
    name: 'Transport',
    color: '#3b82f6',
    icon: 'car',
    is_archived: false,
    created_at: '2026-12-01T00:00:00Z',
  },
];

describe('monthKeyFromDate / addMonths / formatMonthLabel', () => {
  it('builds YYYY-MM from a local date', () => {
    expect(monthKeyFromDate(new Date(2026, 11, 8))).toBe('2026-12');
  });

  it('shifts months across year boundaries', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2025-12', 1)).toBe('2026-01');
  });

  it('formats a readable month label', () => {
    expect(formatMonthLabel('2026-12')).toBe('December 2026');
  });
});

describe('filterTransactionsInMonth', () => {
  it('keeps only rows whose occurred_on falls in the month', () => {
    const rows = [
      tx({ id: '1', occurred_on: '2026-11-30', amount_cents: 100, category_id: 'food' }),
      tx({ id: '2', occurred_on: '2026-12-01', amount_cents: 200, category_id: 'food' }),
      tx({ id: '3', occurred_on: '2026-12-31', amount_cents: 300, category_id: 'transport' }),
      tx({ id: '4', occurred_on: '2027-01-01', amount_cents: 400, category_id: 'food' }),
    ];

    expect(filterTransactionsInMonth(rows, '2026-12').map((row) => row.id)).toEqual(['2', '3']);
  });
});

describe('summarizeMonthSpendByCategory', () => {
  it('sums positive spend by category with share of month total', () => {
    const rows = [
      tx({ id: '1', occurred_on: '2026-12-01', amount_cents: 2500, category_id: 'food' }),
      tx({ id: '2', occurred_on: '2026-12-02', amount_cents: 1500, category_id: 'food' }),
      tx({ id: '3', occurred_on: '2026-12-03', amount_cents: 6000, category_id: 'transport' }),
      // refund / income — excluded from spend total
      tx({ id: '4', occurred_on: '2026-12-04', amount_cents: -1000, category_id: 'food' }),
    ];

    const summary = summarizeMonthSpendByCategory(rows, categories, '2026-12');

    expect(summary.totalCents).toBe(10000);
    expect(summary.slices).toEqual([
      {
        categoryId: 'transport',
        name: 'Transport',
        color: '#3b82f6',
        amountCents: 6000,
        share: 0.6,
      },
      {
        categoryId: 'food',
        name: 'Food',
        color: '#22c55e',
        amountCents: 4000,
        share: 0.4,
      },
    ]);
  });

  it('buckets missing categories as Uncategorized', () => {
    const rows = [
      tx({ id: '1', occurred_on: '2026-12-01', amount_cents: 1000, category_id: null }),
      tx({ id: '2', occurred_on: '2026-12-02', amount_cents: 3000, category_id: 'missing' }),
    ];

    const summary = summarizeMonthSpendByCategory(rows, categories, '2026-12');

    expect(summary.totalCents).toBe(4000);
    expect(summary.slices).toEqual([
      {
        categoryId: null,
        name: 'Uncategorized',
        color: '#9ca3af',
        amountCents: 4000,
        share: 1,
      },
    ]);
  });

  it('returns an empty summary when the month has no spending', () => {
    expect(summarizeMonthSpendByCategory([], categories, '2026-12')).toEqual({
      monthKey: '2026-12',
      totalCents: 0,
      slices: [],
    });
  });
});
