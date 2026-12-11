import { flagAnomalies, robustZScore } from '@/ml/anomalies';

describe('robustZScore', () => {
  it('returns null for tiny samples', () => {
    expect(robustZScore(100, [1, 2, 3])).toBeNull();
  });

  it('flags a large outlier', () => {
    const peers = [1000, 1100, 900, 1050, 950, 1000, 980];
    const z = robustZScore(9000, peers);
    expect(z).not.toBeNull();
    expect(Math.abs(z!)).toBeGreaterThan(3);
  });
});

describe('flagAnomalies', () => {
  it('flags a large first-time merchant', () => {
    const flags = flagAnomalies([
      { id: '1', categoryId: null, merchantClean: 'new cafe', amountCents: 12000 },
      { id: '2', categoryId: 'c1', merchantClean: 'tim hortons', amountCents: 500 },
      { id: '3', categoryId: 'c1', merchantClean: 'tim hortons', amountCents: 450 },
    ]);
    expect(flags.some((f) => f.transactionId === '1' && f.reason === 'new_large_merchant')).toBe(
      true,
    );
  });

  it('skips dismissed ids', () => {
    const flags = flagAnomalies(
      [{ id: '1', categoryId: 'c1', merchantClean: 'rare shop', amountCents: 20000 }],
      { dismissedIds: new Set(['1']) },
    );
    expect(flags).toEqual([]);
  });
});
