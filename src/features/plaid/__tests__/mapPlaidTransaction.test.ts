import {
  assignPlaidOccurrenceIndexes,
  mapPlaidTransaction,
  type PlaidTransactionLike,
} from '@/features/plaid/mapPlaidTransaction';
import { makeDedupeHash } from '@/features/transactions/dedupeHash';

function tx(
  partial: Partial<PlaidTransactionLike> & Pick<PlaidTransactionLike, 'transaction_id'>,
): PlaidTransactionLike {
  return {
    name: 'STORE',
    amount: 12.34,
    date: '2026-12-10',
    pending: false,
    merchant_name: null,
    ...partial,
  };
}

describe('mapPlaidTransaction', () => {
  it('maps posted spend to positive cents and prefers merchant_name', () => {
    const mapped = mapPlaidTransaction(
      tx({
        transaction_id: 'tx_1',
        amount: 12.34,
        date: '2026-12-09',
        merchant_name: 'Tim Hortons',
        name: 'TIM HORTONS #123',
      }),
      0,
    );

    expect(mapped).toEqual({
      plaidTransactionId: 'tx_1',
      occurredOn: '2026-12-09',
      amountCents: 1234,
      merchantRaw: 'Tim Hortons',
      occurrenceIndex: 0,
      dedupeHash: makeDedupeHash({
        occurredOn: '2026-12-09',
        amountCents: 1234,
        merchantRaw: 'Tim Hortons',
        occurrenceIndex: 0,
      }),
    });
  });

  it('falls back to name when merchant_name is missing', () => {
    const mapped = mapPlaidTransaction(
      tx({
        transaction_id: 'tx_2',
        amount: 5,
        merchant_name: null,
        name: '  SQ *COFFEE  ',
      }),
      0,
    );
    expect(mapped?.merchantRaw).toBe('SQ *COFFEE');
    expect(mapped?.amountCents).toBe(500);
  });

  it('maps refunds/inflows as negative cents', () => {
    const mapped = mapPlaidTransaction(
      tx({
        transaction_id: 'tx_3',
        amount: -20.5,
        merchant_name: 'Refund',
      }),
      0,
    );
    expect(mapped?.amountCents).toBe(-2050);
  });

  it('skips pending transactions', () => {
    expect(mapPlaidTransaction(tx({ transaction_id: 'pending_1', pending: true }), 0)).toBeNull();
  });
});

describe('assignPlaidOccurrenceIndexes', () => {
  it('increments occurrence for same day + amount + merchant', () => {
    const rows = assignPlaidOccurrenceIndexes([
      tx({ transaction_id: 'a', amount: 4.5, date: '2026-12-08', merchant_name: 'Tim Hortons' }),
      tx({ transaction_id: 'b', amount: 4.5, date: '2026-12-08', merchant_name: 'Tim Hortons' }),
      tx({ transaction_id: 'c', amount: 9, date: '2026-12-08', merchant_name: 'Tim Hortons' }),
    ]);

    expect(rows.map((r) => r?.occurrenceIndex)).toEqual([0, 1, 0]);
    expect(rows[0]?.dedupeHash).not.toBe(rows[1]?.dedupeHash);
  });

  it('drops pending rows from the result', () => {
    const rows = assignPlaidOccurrenceIndexes([
      tx({ transaction_id: 'p', pending: true, merchant_name: 'X' }),
      tx({ transaction_id: 'ok', merchant_name: 'Y', amount: 1 }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.plaidTransactionId).toBe('ok');
  });
});
