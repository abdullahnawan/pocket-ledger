/** Detect likely once-per-month bills so forecasts don't treat them as daily spend. */

export type RecurringHint = {
  merchantClean: string;
  amountCents: number;
  categoryName?: string | null;
};

const RENT_MERCHANT =
  /\b(rent|landlord|property\s*manag|propertymanagement|lease\s*payment|apartment)\b/i;

const OTHER_MONTHLY_MERCHANT =
  /\b(spotify|netflix|disney\+|insurance|hydro|enbridge|telus|rogers|bell|shaw|fido|koodo|gym|membership)\b/i;

/**
 * Rent / housing / typical monthly bills should be counted once per month,
 * not extrapolated across remaining days.
 */
export function isLikelyMonthlyExpense(tx: RecurringHint): boolean {
  const merchant = (tx.merchantClean || '').trim();
  if (!merchant || tx.amountCents <= 0) return false;

  if (RENT_MERCHANT.test(merchant)) return true;

  const category = (tx.categoryName || '').trim().toLowerCase();
  // Housing category + substantial amount → treat as monthly (rent/utilities).
  if (category === 'housing' && tx.amountCents >= 40_000) return true;

  if (OTHER_MONTHLY_MERCHANT.test(merchant) && tx.amountCents >= 900) return true;

  return false;
}
