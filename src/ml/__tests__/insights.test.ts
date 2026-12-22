import { generateInsights } from '@/ml/insights';

describe('generateInsights', () => {
  it('returns empty-month copy', () => {
    expect(
      generateInsights({
        monthLabel: 'December 2026',
        totalCents: 0,
        slices: [],
        projectedCents: null,
        budgetTotalCents: null,
      }),
    ).toEqual(['No spending logged yet for December 2026.']);
  });

  it('includes top category and projection', () => {
    const lines = generateInsights({
      monthLabel: 'March 2026',
      totalCents: 10000,
      slices: [
        { categoryName: 'Food', cents: 6000 },
        { categoryName: 'Transit', cents: 4000 },
      ],
      projectedCents: 25000,
      budgetTotalCents: 30000,
    });
    expect(lines[0]).toContain('$100.00');
    expect(lines.some((l) => l.includes('Food') && l.includes('60%'))).toBe(true);
    expect(lines.some((l) => l.includes('projected'))).toBe(true);
    expect(lines.some((l) => l.includes('under your total budget'))).toBe(true);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.length).toBeLessThanOrEqual(5);
  });
});
