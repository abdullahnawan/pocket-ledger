import { todayLocalIsoDate } from '@/lib/date';
import { projectMonthEndSpend, type MonthEndProjection } from '@/ml/forecast';
import type { Category, Transaction } from '@/types';

/** Sum positive spend cents per occurred_on day for a YYYY-MM month. */
export function dailySpendCentsForMonth(
  transactions: Transaction[],
  monthKey: string,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const tx of transactions) {
    if (!tx.occurred_on.startsWith(`${monthKey}-`)) continue;
    if (tx.amount_cents <= 0) continue;
    out[tx.occurred_on] = (out[tx.occurred_on] ?? 0) + tx.amount_cents;
  }
  return out;
}

/** as-of date for projection: today if viewing current month, else last day with spend or month end. */
export function asOfIsoForMonth(monthKey: string, daily: Record<string, number>): string {
  const today = todayLocalIsoDate();
  if (today.startsWith(`${monthKey}-`)) {
    return today;
  }
  const days = Object.keys(daily).sort();
  if (days.length > 0) {
    return days[days.length - 1];
  }
  const [y, m] = monthKey.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${monthKey}-${String(last).padStart(2, '0')}`;
}

/** Month-end projection for the screens; null until there is enough history. */
export function projectionForMonth(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
): MonthEndProjection | null {
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const asOf = asOfIsoForMonth(monthKey, dailySpendCentsForMonth(transactions, monthKey));
  return projectMonthEndSpend(
    transactions.map((tx) => ({
      occurredOn: tx.occurred_on,
      amountCents: tx.amount_cents,
      merchantClean: tx.merchant_clean ?? tx.merchant_raw,
      categoryName: tx.category_id ? names.get(tx.category_id) : null,
    })),
    asOf,
    monthKey,
  );
}
