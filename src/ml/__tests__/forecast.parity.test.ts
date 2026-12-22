import {
  baselineProjectMonthEnd,
  dayOfWeekAwareProject,
  exponentialSmoothingProject,
  projectMonthEndSpend,
} from '@/ml/forecast';

describe('forecast parity fixtures', () => {
  const daily: Record<string, number> = {};
  for (let d = 1; d <= 10; d += 1) {
    daily[`2026-03-${String(d).padStart(2, '0')}`] = 1000;
  }

  it('matches Python baseline for flat $10/day through Mar 10', () => {
    expect(baselineProjectMonthEnd(daily, '2026-03-10')).toBe(31000);
  });

  it('returns positive projections for SES and DOW methods', () => {
    expect(exponentialSmoothingProject(daily, '2026-03-10')).toBeGreaterThan(0);
    expect(dayOfWeekAwareProject(daily, '2026-03-10')).toBeGreaterThan(0);
  });
});

describe('projectMonthEndSpend', () => {
  it('returns null when there are only a few purchases', () => {
    const result = projectMonthEndSpend(
      [
        {
          occurredOn: '2026-03-01',
          amountCents: 180000,
          merchantClean: 'apartment rent',
          categoryName: 'Housing',
        },
        { occurredOn: '2026-03-02', amountCents: 500, merchantClean: 'tim hortons' },
        { occurredOn: '2026-03-03', amountCents: 1200, merchantClean: 'uber' },
      ],
      '2026-03-10',
      '2026-03',
    );
    expect(result).toBeNull();
  });

  it('counts rent once and extrapolates only variable spend', () => {
    const variable = Array.from({ length: 10 }, (_, i) => {
      const day = String(i + 1).padStart(2, '0');
      return {
        occurredOn: `2026-03-${day}`,
        amountCents: 1000,
        merchantClean: 'tim hortons',
        categoryName: 'Food',
      };
    });
    const result = projectMonthEndSpend(
      [
        {
          occurredOn: '2026-03-01',
          amountCents: 150000,
          merchantClean: 'apartment rent',
          categoryName: 'Housing',
        },
        ...variable,
      ],
      '2026-03-10',
      '2026-03',
    );
    expect(result).not.toBeNull();
    expect(result!.monthlyFixedCents).toBe(150000);
    // Variable projection should match DOW on $10/day only (not rent×remaining days).
    expect(result!.variableProjectedCents).toBe(
      dayOfWeekAwareProject(dailyFrom(variable), '2026-03-10'),
    );
    expect(result!.cents).toBe(result!.variableProjectedCents + 150000);
    expect(result!.explanation.toLowerCase()).toContain('rent');
  });
});

function dailyFrom(txs: { occurredOn: string; amountCents: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const tx of txs) {
    out[tx.occurredOn] = (out[tx.occurredOn] ?? 0) + tx.amountCents;
  }
  return out;
}
