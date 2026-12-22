/** Month-end spend projection (integer cents). Parity with Python pocket_ml.forecast. */

import { isLikelyMonthlyExpense } from '@/ml/recurring';

export type ForecastTransaction = {
  occurredOn: string;
  amountCents: number;
  merchantClean: string;
  categoryName?: string | null;
};

export type MonthEndProjection = {
  cents: number;
  method: 'dow_aware';
  explanation: string;
  monthlyFixedCents: number;
  variableProjectedCents: number;
};

/** Enough variable day-to-day spend before extrapolating a month-end total. */
export const MIN_VARIABLE_TX_FOR_PROJECTION = 8;
export const MIN_DISTINCT_DAYS_FOR_PROJECTION = 5;

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map((x) => Number.parseInt(x, 10));
  return { year: y, month: m, day: d };
}

function spendSoFar(daily: Record<string, number>, asOfIso: string): number {
  return Object.entries(daily).reduce((sum, [day, cents]) => {
    if (day <= asOfIso && cents > 0) return sum + cents;
    return sum;
  }, 0);
}

function buildDaily(txs: ForecastTransaction[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const tx of txs) {
    if (tx.amountCents <= 0) continue;
    out[tx.occurredOn] = (out[tx.occurredOn] ?? 0) + tx.amountCents;
  }
  return out;
}

export function baselineProjectMonthEnd(daily: Record<string, number>, asOfIso: string): number {
  const { year, month, day } = parseIsoDate(asOfIso);
  if (day <= 0) return 0;
  const soFar = spendSoFar(daily, asOfIso);
  return Math.round((soFar / day) * daysInMonth(year, month));
}

export function exponentialSmoothingProject(
  daily: Record<string, number>,
  asOfIso: string,
  alpha = 0.35,
): number {
  const { year, month, day } = parseIsoDate(asOfIso);
  const soFar = spendSoFar(daily, asOfIso);
  const series: number[] = [];
  for (let d = 1; d <= day; d += 1) {
    const key = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    series.push(Math.max(0, daily[key] ?? 0));
  }
  if (series.length === 0) return 0;
  let level = series[0];
  for (let i = 1; i < series.length; i += 1) {
    level = alpha * series[i] + (1 - alpha) * level;
  }
  const remaining = daysInMonth(year, month) - day;
  return Math.round(soFar + level * remaining);
}

export function dayOfWeekAwareProject(daily: Record<string, number>, asOfIso: string): number {
  const { year, month, day } = parseIsoDate(asOfIso);
  const soFar = spendSoFar(daily, asOfIso);
  const buckets: number[][] = [[], [], [], [], [], [], []];
  for (let d = 1; d <= day; d += 1) {
    const key = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dt = new Date(year, month - 1, d);
    buckets[dt.getDay() === 0 ? 6 : dt.getDay() - 1].push(Math.max(0, daily[key] ?? 0));
  }
  // Python date.weekday(): Mon=0 … Sun=6. JS getDay(): Sun=0 … Sat=6 → map above.
  const overall = day ? soFar / day : 0;
  const averages = buckets.map((vals) =>
    vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : overall,
  );
  let remaining = 0;
  const dim = daysInMonth(year, month);
  for (let d = day + 1; d <= dim; d += 1) {
    const dt = new Date(year, month - 1, d);
    const weekday = dt.getDay() === 0 ? 6 : dt.getDay() - 1;
    remaining += averages[weekday];
  }
  return Math.round(soFar + remaining);
}

/**
 * Project month-end spend.
 * Monthly bills (rent, etc.) are counted once; only day-to-day spend is extrapolated.
 * Returns null until there is enough variable history.
 */
export function projectMonthEndSpend(
  transactions: ForecastTransaction[],
  asOfIso: string,
  monthKey: string,
): MonthEndProjection | null {
  const inMonth = transactions.filter(
    (tx) => tx.occurredOn.startsWith(`${monthKey}-`) && tx.amountCents > 0,
  );

  const monthly = inMonth.filter((tx) =>
    isLikelyMonthlyExpense({
      merchantClean: tx.merchantClean,
      amountCents: tx.amountCents,
      categoryName: tx.categoryName,
    }),
  );
  const variable = inMonth.filter(
    (tx) =>
      !isLikelyMonthlyExpense({
        merchantClean: tx.merchantClean,
        amountCents: tx.amountCents,
        categoryName: tx.categoryName,
      }),
  );

  const variableDaily = buildDaily(variable);
  const distinctDays = Object.keys(variableDaily).length;
  if (
    variable.length < MIN_VARIABLE_TX_FOR_PROJECTION ||
    distinctDays < MIN_DISTINCT_DAYS_FOR_PROJECTION
  ) {
    return null;
  }

  const monthlyFixedCents = monthly.reduce((sum, tx) => sum + tx.amountCents, 0);
  const variableProjectedCents = dayOfWeekAwareProject(variableDaily, asOfIso);
  const cents = variableProjectedCents + monthlyFixedCents;

  const rentNote =
    monthlyFixedCents > 0
      ? ` Monthly bills like rent ($${(monthlyFixedCents / 100).toFixed(0)}) are counted once, not spread across every day.`
      : '';

  return {
    cents,
    method: 'dow_aware',
    monthlyFixedCents,
    variableProjectedCents,
    explanation:
      `Day-to-day spend is projected from your weekday averages so far (${variable.length} purchases across ${distinctDays} days).` +
      rentNote,
  };
}
