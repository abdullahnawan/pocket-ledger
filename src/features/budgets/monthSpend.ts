import type { Category, Transaction } from '@/types';

export const UNCATEGORIZED_COLOR = '#9ca3af';

export type MonthSpendSlice = {
  categoryId: string | null;
  name: string;
  color: string;
  amountCents: number;
  /** Share of month spending total, 0–1. */
  share: number;
};

export type MonthSpendSummary = {
  monthKey: string;
  totalCents: number;
  slices: MonthSpendSlice[];
};

/** Local calendar month key YYYY-MM. */
export function monthKeyFromDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function addMonths(monthKey: string, delta: number): string {
  const [yearPart, monthPart] = monthKey.split('-').map(Number);
  const year = yearPart ?? 0;
  const monthIndex = (monthPart ?? 1) - 1 + delta;
  const shifted = new Date(year, monthIndex, 1);
  return monthKeyFromDate(shifted);
}

export function formatMonthLabel(monthKey: string): string {
  const [yearPart, monthPart] = monthKey.split('-').map(Number);
  const year = yearPart ?? 0;
  const month = monthPart ?? 1;
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function filterTransactionsInMonth(
  transactions: Transaction[],
  monthKey: string,
): Transaction[] {
  return transactions.filter((tx) => tx.occurred_on.startsWith(`${monthKey}-`));
}

/**
 * Positive amount_cents only (spending). Refunds/income are excluded from the
 * month total and category shares.
 */
export function summarizeMonthSpendByCategory(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
): MonthSpendSummary {
  const inMonth = filterTransactionsInMonth(transactions, monthKey);
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const byBucket = new Map<string, { category: Category | null; amountCents: number }>();

  for (const tx of inMonth) {
    if (tx.amount_cents <= 0) {
      continue;
    }
    const category = tx.category_id ? (categoryById.get(tx.category_id) ?? null) : null;
    const bucketKey = category?.id ?? '__uncategorized__';
    const existing = byBucket.get(bucketKey);
    if (existing) {
      existing.amountCents += tx.amount_cents;
    } else {
      byBucket.set(bucketKey, { category, amountCents: tx.amount_cents });
    }
  }

  let totalCents = 0;
  for (const bucket of byBucket.values()) {
    totalCents += bucket.amountCents;
  }

  if (totalCents === 0) {
    return { monthKey, totalCents: 0, slices: [] };
  }

  const slices: MonthSpendSlice[] = [...byBucket.values()]
    .map(({ category, amountCents }) => ({
      categoryId: category?.id ?? null,
      name: category?.name ?? 'Uncategorized',
      color: category?.color ?? UNCATEGORIZED_COLOR,
      amountCents,
      share: amountCents / totalCents,
    }))
    .sort((a, b) => b.amountCents - a.amountCents);

  return { monthKey, totalCents, slices };
}
