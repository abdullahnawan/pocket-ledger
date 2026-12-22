import { flagAnomalies, robustZScore } from '@/ml/anomalies';

describe('robustZScore', () => {
  it('returns null for thin samples', () => {
    expect(robustZScore(100, [1, 2, 3, 4, 5, 6, 7])).toBeNull();
  });

  it('flags a large outlier among many peers', () => {
    const peers = [1000, 1100, 900, 1050, 950, 1000, 980, 1020, 990, 1010];
    const z = robustZScore(9000, peers);
    expect(z).not.toBeNull();
    expect(Math.abs(z!)).toBeGreaterThan(5);
  });
});

describe('flagAnomalies', () => {
  it('stays quiet with only a few purchases', () => {
    const flags = flagAnomalies([
      { id: '1', categoryId: null, merchantClean: 'new cafe', amountCents: 12000 },
      { id: '2', categoryId: 'c1', merchantClean: 'tim hortons', amountCents: 500 },
      { id: '3', categoryId: 'c1', merchantClean: 'tim hortons', amountCents: 450 },
    ]);
    expect(flags).toEqual([]);
  });

  it('does not flag rent as unusual', () => {
    const coffee = Array.from({ length: 12 }, (_, i) => ({
      id: `c${i}`,
      categoryId: 'food',
      categoryName: 'Food',
      merchantClean: 'tim hortons',
      amountCents: 500 + (i % 3) * 50,
    }));
    const flags = flagAnomalies([
      ...coffee,
      {
        id: 'rent',
        categoryId: 'house',
        categoryName: 'Housing',
        merchantClean: 'apartment rent',
        amountCents: 180000,
      },
    ]);
    expect(flags.find((f) => f.transactionId === 'rent')).toBeUndefined();
  });

  it('skips dismissed ids', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      id: String(i),
      categoryId: 'c1',
      merchantClean: i === 0 ? 'rare shop' : 'tim hortons',
      amountCents: i === 0 ? 20000 : 500,
    }));
    const flags = flagAnomalies(many, { dismissedIds: new Set(['0']) });
    expect(flags.find((f) => f.transactionId === '0')).toBeUndefined();
  });
});
