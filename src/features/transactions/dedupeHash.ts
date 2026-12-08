/** Normalize merchant text before hashing (trim + collapse spaces + lower case). */
export function normalizeMerchantRaw(merchantRaw: string): string {
  return merchantRaw.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Stable dedupe key for a transaction.
 * occurrenceIndex distinguishes same day + amount + merchant rows (e.g. two coffees).
 */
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
  ].join('|');
  return fnv1aHex(payload);
}

function fnv1aHex(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
