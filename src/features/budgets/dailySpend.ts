import { todayLocalIsoDate } from '@/lib/date';
import type { Transaction } from '@/types';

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
