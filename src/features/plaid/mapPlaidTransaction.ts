import { makeDedupeHash, normalizeMerchantRaw } from '@/features/transactions/dedupeHash';

/** Minimal Plaid transaction shape we care about for sync. */
export type PlaidTransactionLike = {
  transaction_id: string;
  name: string;
  amount: number;
  date: string;
  pending: boolean;
  merchant_name?: string | null;
};

export type MappedPlaidTransaction = {
  plaidTransactionId: string;
  occurredOn: string;
  amountCents: number;
  merchantRaw: string;
  occurrenceIndex: number;
  dedupeHash: string;
};

/** Convert dollars to integer cents (CAD). */
export function dollarsToCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Map one Plaid transaction into Pocket Ledger fields.
 * Pending rows are skipped (we wait until the bank posts them).
 */
export function mapPlaidTransaction(
  tx: PlaidTransactionLike,
  occurrenceIndex: number,
): MappedPlaidTransaction | null {
  if (tx.pending) {
    return null;
  }

  const merchantRaw = (tx.merchant_name?.trim() || tx.name).trim();
  if (!merchantRaw || !tx.date || !tx.transaction_id) {
    return null;
  }

  const amountCents = dollarsToCents(tx.amount);
  return {
    plaidTransactionId: tx.transaction_id,
    occurredOn: tx.date,
    amountCents,
    merchantRaw,
    occurrenceIndex,
    dedupeHash: makeDedupeHash({
      occurredOn: tx.date,
      amountCents,
      merchantRaw,
      occurrenceIndex,
    }),
  };
}

/**
 * Map a batch, assigning occurrenceIndex within same day + amount + merchant
 * (stable order: input order). Pending rows are dropped.
 */
export function assignPlaidOccurrenceIndexes(
  txs: PlaidTransactionLike[],
): MappedPlaidTransaction[] {
  const counts = new Map<string, number>();
  const out: MappedPlaidTransaction[] = [];

  for (const tx of txs) {
    if (tx.pending) {
      continue;
    }
    const merchantRaw = (tx.merchant_name?.trim() || tx.name).trim();
    if (!merchantRaw || !tx.date || !tx.transaction_id) {
      continue;
    }
    const amountCents = dollarsToCents(tx.amount);
    const key = [tx.date, String(amountCents), normalizeMerchantRaw(merchantRaw)].join('|');
    const occurrenceIndex = counts.get(key) ?? 0;
    counts.set(key, occurrenceIndex + 1);

    const mapped = mapPlaidTransaction(tx, occurrenceIndex);
    if (mapped) {
      out.push(mapped);
    }
  }

  return out;
}
