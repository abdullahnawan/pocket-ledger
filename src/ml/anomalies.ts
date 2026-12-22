/** Unusual-spend flags: robust z-score + large first-time merchant. */

import { isLikelyMonthlyExpense } from '@/ml/recurring';

export type AnomalyTransaction = {
  id: string;
  categoryId: string | null;
  categoryName?: string | null;
  merchantClean: string;
  amountCents: number;
};

export type AnomalyFlag = {
  transactionId: string;
  reason: 'robust_z' | 'new_large_merchant';
  explanation: string;
  score?: number;
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function mad(values: number[], med: number): number {
  const deviations = values.map((v) => Math.abs(v - med));
  return median(deviations);
}

/** Robust z = 0.6745 * (x - median) / MAD; null when the sample is too thin. */
export function robustZScore(value: number, peers: number[]): number | null {
  // Need a real distribution — a handful of coffees + one lunch is not enough.
  if (peers.length < 8) return null;
  const med = median(peers);
  const madVal = mad(peers, med);
  if (madVal === 0) return null;
  return (0.6745 * (value - med)) / madVal;
}

export function flagAnomalies(
  transactions: AnomalyTransaction[],
  options?: {
    zThreshold?: number;
    largeCents?: number;
    minAbsDeltaCents?: number;
    minTransactions?: number;
    dismissedIds?: Set<string>;
  },
): AnomalyFlag[] {
  const zThreshold = options?.zThreshold ?? 5;
  const largeCents = options?.largeCents ?? 15_000; // $150
  const minAbsDeltaCents = options?.minAbsDeltaCents ?? 5_000; // $50 vs category median
  const minTransactions = options?.minTransactions ?? 12;
  const dismissed = options?.dismissedIds ?? new Set<string>();

  const spend = transactions.filter((tx) => tx.amountCents > 0);
  // Quiet until there is enough history to know what "normal" looks like.
  if (spend.length < minTransactions) return [];

  const flags: AnomalyFlag[] = [];

  const byCategory = new Map<string, number[]>();
  for (const tx of spend) {
    if (!tx.categoryId) continue;
    const list = byCategory.get(tx.categoryId) ?? [];
    list.push(tx.amountCents);
    byCategory.set(tx.categoryId, list);
  }

  const merchantCounts = new Map<string, number>();
  for (const tx of spend) {
    const key = tx.merchantClean.trim().toLowerCase();
    if (!key) continue;
    merchantCounts.set(key, (merchantCounts.get(key) ?? 0) + 1);
  }

  for (const tx of spend) {
    if (dismissed.has(tx.id)) continue;

    // Rent and other monthly bills are supposed to be large — not anomalies.
    if (
      isLikelyMonthlyExpense({
        merchantClean: tx.merchantClean,
        amountCents: tx.amountCents,
        categoryName: tx.categoryName,
      })
    ) {
      continue;
    }

    if (tx.categoryId) {
      const pool = byCategory.get(tx.categoryId) ?? [];
      // Leave-one-out so the candidate does not inflate its own median/MAD.
      const peers = pool.filter((_, i) => {
        // Remove one occurrence of this amount (the transaction itself).
        const idx = pool.indexOf(tx.amountCents);
        return i !== idx;
      });
      const med = peers.length ? median(peers) : 0;
      const z = robustZScore(tx.amountCents, peers);
      if (
        z !== null &&
        Math.abs(z) >= zThreshold &&
        Math.abs(tx.amountCents - med) >= minAbsDeltaCents
      ) {
        flags.push({
          transactionId: tx.id,
          reason: 'robust_z',
          score: z,
          explanation: `Much higher than usual for this category (about ${formatDollars(tx.amountCents - med)} above the typical amount).`,
        });
        continue;
      }
    }

    const key = tx.merchantClean.trim().toLowerCase();
    if (key && (merchantCounts.get(key) ?? 0) === 1 && tx.amountCents >= largeCents) {
      flags.push({
        transactionId: tx.id,
        reason: 'new_large_merchant',
        explanation: `First time seeing “${key}” at ${formatDollars(tx.amountCents)}.`,
      });
    }
  }

  return flags;
}

function formatDollars(cents: number): string {
  const dollars = Math.abs(cents) / 100;
  return `$${dollars.toFixed(dollars >= 100 ? 0 : 2)}`;
}
