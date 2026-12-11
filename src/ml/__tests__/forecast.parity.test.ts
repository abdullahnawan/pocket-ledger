import {
  baselineProjectMonthEnd,
  dayOfWeekAwareProject,
  exponentialSmoothingProject,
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
