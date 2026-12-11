/** Unusual-spend flags: robust z-score + large first-time merchant. */

export type AnomalyTransaction = {
  id: string;
  categoryId: string | null;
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

/** Robust z = 0.6745 * (x - median) / MAD; flag when |z| >= threshold. */
export function robustZScore(value: number, peers: number[]): number | null {
  if (peers.length < 4) return null;
  const med = median(peers);
  const madVal = mad(peers, med);
  if (madVal === 0) return null;
  return (0.6745 * (value - med)) / madVal;
}

export function flagAnomalies(
  transactions: AnomalyTransaction[],
  options?: { zThreshold?: number; largeCents?: number; dismissedIds?: Set<string> },
): AnomalyFlag[] {
  const zThreshold = options?.zThreshold ?? 3.5;
  const largeCents = options?.largeCents ?? 8000;
  const dismissed = options?.dismissedIds ?? new Set<string>();
  const flags: AnomalyFlag[] = [];

  const byCategory = new Map<string, number[]>();
  for (const tx of transactions) {
    if (!tx.categoryId || tx.amountCents <= 0) continue;
    const list = byCategory.get(tx.categoryId) ?? [];
    list.push(tx.amountCents);
    byCategory.set(tx.categoryId, list);
  }

  const merchantCounts = new Map<string, number>();
  for (const tx of transactions) {
    const key = tx.merchantClean.trim().toLowerCase();
    if (!key) continue;
    merchantCounts.set(key, (merchantCounts.get(key) ?? 0) + 1);
  }

  for (const tx of transactions) {
    if (dismissed.has(tx.id) || tx.amountCents <= 0) continue;

    if (tx.categoryId) {
      const peers = (byCategory.get(tx.categoryId) ?? []).filter((v) => v !== tx.amountCents);
      // Include the value itself in distribution for stability with small n
      const pool = byCategory.get(tx.categoryId) ?? [];
      const z = robustZScore(tx.amountCents, pool);
      if (z !== null && Math.abs(z) >= zThreshold) {
        flags.push({
          transactionId: tx.id,
          reason: 'robust_z',
          score: z,
          explanation: `Amount is unusual for this category (robust z≈${z.toFixed(1)}).`,
        });
        continue;
      }
      void peers;
    }

    const key = tx.merchantClean.trim().toLowerCase();
    if (key && (merchantCounts.get(key) ?? 0) === 1 && tx.amountCents >= largeCents) {
      flags.push({
        transactionId: tx.id,
        reason: 'new_large_merchant',
        explanation: `First time seeing “${key}” with a large amount.`,
      });
    }
  }

  return flags;
}
