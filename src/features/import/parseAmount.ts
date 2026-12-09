import { parseCadToCents } from '@/lib/money';

/** Parse a CSV money cell into integer cents (preserves sign from the file). */
export function parseSignedCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  // Allow parentheses for accounting negatives: (12.34)
  const paren = /^\((.+)\)$/.exec(trimmed);
  if (paren) {
    const inner = parseCadToCents(paren[1] ?? '');
    return inner === null ? null : -Math.abs(inner);
  }
  return parseCadToCents(trimmed);
}

/**
 * Convert bank columns into Pocket Ledger amount_cents
 * (positive = spending, negative = refund/income).
 *
 * amountSign:
 * - bankSigned — CSV negative means money out (RBC/BMO); we flip into ledger cents
 * - ledger — CSV value is already Pocket Ledger signed (generic mapper)
 */
export function bankColumnsToAmountCents(input: {
  amountRaw?: string;
  debitRaw?: string;
  creditRaw?: string;
  amountSign?: 'bankSigned' | 'ledger';
}): number | null {
  const debit = input.debitRaw?.trim() ? parseSignedCents(input.debitRaw) : null;
  const credit = input.creditRaw?.trim() ? parseSignedCents(input.creditRaw) : null;

  if (debit !== null && debit !== 0) {
    return Math.abs(debit);
  }
  if (credit !== null && credit !== 0) {
    return -Math.abs(credit);
  }

  if (input.amountRaw !== undefined && input.amountRaw.trim()) {
    const signed = parseSignedCents(input.amountRaw);
    if (signed === null) {
      return null;
    }
    if ((input.amountSign ?? 'bankSigned') === 'ledger') {
      return signed;
    }
    // Bank signed: negative = money out = spending.
    return -signed;
  }

  return null;
}
