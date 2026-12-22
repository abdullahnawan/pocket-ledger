import { isLikelyMonthlyExpense } from '@/ml/recurring';

describe('isLikelyMonthlyExpense', () => {
  it('treats rent merchants as monthly', () => {
    expect(isLikelyMonthlyExpense({ merchantClean: 'apartment rent', amountCents: 180000 })).toBe(
      true,
    );
    expect(isLikelyMonthlyExpense({ merchantClean: 'Landlord ACME', amountCents: 150000 })).toBe(
      true,
    );
  });

  it('treats large Housing category spend as monthly', () => {
    expect(
      isLikelyMonthlyExpense({
        merchantClean: '123 main st',
        amountCents: 160000,
        categoryName: 'Housing',
      }),
    ).toBe(true);
  });

  it('does not treat coffee as monthly', () => {
    expect(isLikelyMonthlyExpense({ merchantClean: 'tim hortons', amountCents: 450 })).toBe(false);
  });
});
