import { groupTransactionsByDay } from '@/features/transactions/groupByDay';
import type { Transaction } from '@/types';

function tx(
  partial: Partial<Transaction> & Pick<Transaction, 'id' | 'occurred_on' | 'amount_cents'>,
): Transaction {
  return {
    user_id: 'u1',
    merchant_raw: 'Shop',
    merchant_clean: null,
    category_id: null,
    note: null,
    source: 'manual',
    import_id: null,
    plaid_transaction_id: null,
    dedupe_hash: partial.id,
    category_source: 'user',
    model_suggested_category_id: null,
    model_confidence: null,
    created_at: '2026-12-08T00:00:00Z',
    ...partial,
  };
}

describe('groupTransactionsByDay', () => {
  it('groups by day newest first and sums amounts', () => {
    const groups = groupTransactionsByDay([
      tx({ id: '1', occurred_on: '2026-12-07', amount_cents: 100 }),
      tx({ id: '2', occurred_on: '2026-12-08', amount_cents: 250 }),
      tx({ id: '3', occurred_on: '2026-12-08', amount_cents: 50 }),
    ]);

    expect(groups.map((g) => g.occurredOn)).toEqual(['2026-12-08', '2026-12-07']);
    expect(groups[0]?.totalCents).toBe(300);
    expect(groups[0]?.items).toHaveLength(2);
  });
});
