import { insertManualPurchase } from '@/features/transactions/transactionsApi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

describe('insertManualPurchase', () => {
  it('inserts a manual row with a dedupe hash and user category source', async () => {
    const saved = { id: 'tx1', source: 'manual' };
    const single = jest.fn().mockResolvedValue({ data: saved, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const insert = jest.fn().mockReturnValue({ select });
    from.mockReturnValue({ insert });

    const result = await insertManualPurchase({
      userId: 'user-1',
      occurredOn: '2026-12-08',
      amountCents: 499,
      merchantRaw: '  Starbucks ',
      categoryId: 'cat-1',
      note: 'latte',
    });

    expect(result).toEqual(saved);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        amount_cents: 499,
        merchant_raw: 'Starbucks',
        category_id: 'cat-1',
        source: 'manual',
        category_source: 'user',
        note: 'latte',
        dedupe_hash: expect.any(String),
      }),
    );
  });
});
