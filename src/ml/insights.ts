import { formatCentsCad } from '@/lib/money';

export type InsightSpendSlice = {
  categoryName: string;
  cents: number;
};

export type InsightInput = {
  monthLabel: string;
  totalCents: number;
  slices: InsightSpendSlice[];
  projectedCents: number | null;
  budgetTotalCents: number | null;
};

/** Build 3–5 plain-language insight sentences from month numbers. */
export function generateInsights(input: InsightInput): string[] {
  const lines: string[] = [];
  const { monthLabel, totalCents, slices, projectedCents, budgetTotalCents } = input;

  if (totalCents <= 0) {
    return [`No spending logged yet for ${monthLabel}.`];
  }

  lines.push(`You've spent ${formatCentsCad(totalCents)} so far in ${monthLabel}.`);

  const sorted = [...slices].sort((a, b) => b.cents - a.cents);
  if (sorted[0]) {
    const share = Math.round((sorted[0].cents / totalCents) * 100);
    lines.push(`${sorted[0].categoryName} is your top category at ${share}% of spending.`);
  }

  if (sorted[1]) {
    lines.push(`${sorted[1].categoryName} is second at ${formatCentsCad(sorted[1].cents)}.`);
  }

  if (projectedCents !== null && projectedCents > 0) {
    lines.push(
      `At this pace you're projected to end the month around ${formatCentsCad(projectedCents)}.`,
    );
  }

  if (budgetTotalCents !== null && budgetTotalCents > 0 && projectedCents !== null) {
    const delta = budgetTotalCents - projectedCents;
    if (delta >= 0) {
      lines.push(`That puts you about ${formatCentsCad(delta)} under your total budget.`);
    } else {
      lines.push(`That puts you about ${formatCentsCad(-delta)} over your total budget.`);
    }
  }

  return lines.slice(0, 5);
}
