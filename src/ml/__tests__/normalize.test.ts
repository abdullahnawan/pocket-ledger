import { normalizeMerchant } from '@/ml/normalize';

describe('normalizeMerchant', () => {
  it.each([
    ['SQ *TIM HORTONS #1234 TORONTO ON', 'tim hortons'],
    ['TST*STARBUCKS VANCOUVER ON', 'starbucks'],
    ['TST *McDonalds #0088', 'mcdonalds'],
    ['SQ*UBER EATS CALGARY ON', 'uber eats'],
    ['PAYPAL *SPOTIFY', 'spotify'],
    ['PP*NETFLIX', 'netflix'],
    ['  Loblaws  #4521  Mississauga ON  ', 'loblaws'],
    ['SHOPPERS DRUG MART #991 TORONTO ON', 'shoppers drug mart'],
    ['Amazon.ca', 'amazon'],
    ['AMAZON.CA #AB12CD', 'amazon'],
    ['tim hortons', 'tim hortons'],
    ['', ''],
    ['   ', ''],
    ['SQ *NO FRILLS #12 OTTAWA ON', 'no frills'],
    ['TST*SHOPPERS DRUG MART', 'shoppers drug mart'],
  ])('normalizes %j → %j', (raw, expected) => {
    expect(normalizeMerchant(raw)).toBe(expected);
  });

  it('is idempotent', () => {
    const raw = 'SQ *TIM HORTONS #1234 TORONTO ON';
    const once = normalizeMerchant(raw);
    expect(normalizeMerchant(once)).toBe(once);
  });
});
