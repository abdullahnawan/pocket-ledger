import parityCases from '@/ml/__fixtures__/categorizer_parity.json';
import { getCategorizerModel, predictCategoryProba, suggestCategory } from '@/ml/categorizer';

type ParityCase = {
  merchant_clean: string;
  amount_cents: number;
  category: string;
  proba: number[];
};

describe('categorizer Python/TS parity', () => {
  it('matches Python labels and class probabilities on the shared fixture', () => {
    const cases = parityCases as ParityCase[];
    const classes = getCategorizerModel().classes;
    expect(cases.length).toBeGreaterThanOrEqual(40);

    for (const row of cases) {
      const suggestion = suggestCategory(row.merchant_clean, row.amount_cents);
      expect(suggestion.category).toBe(row.category);

      const probs = predictCategoryProba(row.merchant_clean, row.amount_cents);
      expect(probs).toHaveLength(row.proba.length);
      probs.forEach((p, i) => {
        expect(p).toBeCloseTo(row.proba[i], 5);
        expect(suggestion.probabilities[classes[i]]).toBeCloseTo(row.proba[i], 5);
      });
    }
  });
});
