import { normalizeMerchantRaw } from '@/features/transactions/dedupeHash';
import type { ParsedImportRow } from '@/features/import/types';

/** Assign occurrenceIndex within same day + amount + merchant (file order). */
export function assignOccurrenceIndexes(rows: ParsedImportRow[]): ParsedImportRow[] {
  const counts = new Map<string, number>();

  return rows.map((row) => {
    if (row.occurredOn === null || row.amountCents === null) {
      return { ...row, occurrenceIndex: 0 };
    }
    const key = [
      row.occurredOn,
      String(row.amountCents),
      normalizeMerchantRaw(row.merchantRaw),
    ].join('|');
    const index = counts.get(key) ?? 0;
    counts.set(key, index + 1);
    return { ...row, occurrenceIndex: index };
  });
}
