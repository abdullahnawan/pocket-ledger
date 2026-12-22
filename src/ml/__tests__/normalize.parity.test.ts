import parityCases from '@/ml/__fixtures__/normalize_parity.json';
import { normalizeMerchant } from '@/ml/normalize';

type ParityCase = { merchant_raw: string; merchant_clean: string };

describe('normalizeMerchant Python/TS parity', () => {
  it('matches Python outputs on the shared fixture', () => {
    const cases = parityCases as ParityCase[];
    expect(cases.length).toBeGreaterThanOrEqual(50);

    for (const row of cases) {
      expect(normalizeMerchant(row.merchant_raw)).toBe(row.merchant_clean);
    }
  });
});
