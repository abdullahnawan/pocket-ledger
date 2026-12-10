/** Keep in sync with src/features/plaid/mapPlaidTransaction.ts + dedupeHash.ts */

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

export function normalizeMerchantRaw(merchantRaw: string): string {
  return merchantRaw.trim().replace(/\s+/g, " ").toLowerCase();
}

export function makeDedupeHash(input: {
  occurredOn: string;
  amountCents: number;
  merchantRaw: string;
  occurrenceIndex: number;
}): string {
  const merchant = normalizeMerchantRaw(input.merchantRaw);
  const payload = [
    input.occurredOn,
    String(input.amountCents),
    merchant,
    String(input.occurrenceIndex),
  ].join("|");
  return fnv1aHex(payload);
}

function fnv1aHex(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function dollarsToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function assignPlaidOccurrenceIndexes(
  txs: PlaidTransactionLike[],
): MappedPlaidTransaction[] {
  const counts = new Map<string, number>();
  const out: MappedPlaidTransaction[] = [];

  for (const tx of txs) {
    if (tx.pending) continue;
    const merchantRaw = (tx.merchant_name?.trim() || tx.name).trim();
    if (!merchantRaw || !tx.date || !tx.transaction_id) continue;

    const amountCents = dollarsToCents(tx.amount);
    const key = [tx.date, String(amountCents), normalizeMerchantRaw(merchantRaw)].join("|");
    const occurrenceIndex = counts.get(key) ?? 0;
    counts.set(key, occurrenceIndex + 1);

    out.push({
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
    });
  }

  return out;
}
