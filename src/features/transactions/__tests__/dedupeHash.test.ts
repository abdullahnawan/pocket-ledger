import { makeDedupeHash, normalizeMerchantRaw } from '@/features/transactions/dedupeHash';

describe('normalizeMerchantRaw', () => {
  it('trims, lowercases, and collapses spaces', () => {
    expect(normalizeMerchantRaw('  Tim  Hortons  ')).toBe('tim hortons');
  });
});

describe('makeDedupeHash', () => {
  it('is stable for the same inputs', () => {
    const a = makeDedupeHash({
      occurredOn: '2026-12-08',
      amountCents: 450,
      merchantRaw: 'Tim Hortons',
      occurrenceIndex: 0,
    });
    const b = makeDedupeHash({
      occurredOn: '2026-12-08',
      amountCents: 450,
      merchantRaw: '  tim   hortons ',
      occurrenceIndex: 0,
    });
    expect(a).toBe(b);
  });

  it('changes when the occurrence index changes', () => {
    const first = makeDedupeHash({
      occurredOn: '2026-12-08',
      amountCents: 450,
      merchantRaw: 'Tim Hortons',
      occurrenceIndex: 0,
    });
    const second = makeDedupeHash({
      occurredOn: '2026-12-08',
      amountCents: 450,
      merchantRaw: 'Tim Hortons',
      occurrenceIndex: 1,
    });
    expect(first).not.toBe(second);
  });
});
