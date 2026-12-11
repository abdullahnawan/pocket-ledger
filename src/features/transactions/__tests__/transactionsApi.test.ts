import {
  insertManualPurchase,
  updateTransaction,
} from '@/features/transactions/transactionsApi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

describe('insertManualPurchase', () => {
  it('inserts a manual row with cleaned merchant, dedupe hash, and user category source', async () => {
    const saved = { id: 'tx1', source: 'manual' };
    const single = jest.fn().mockResolvedValue({ data: saved, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const insert = jest.fn().mockReturnValue({ select });
    from.mockReturnValue({ insert });

    const result = await insertManualPurchase({
      userId: 'user-1',
      occurredOn: '2026-12-08',
      amountCents: 499,
      merchantRaw: '  SQ *TIM HORTONS #1234 TORONTO ON ',
      categoryId: 'cat-1',
      note: 'latte',
    });

    expect(result).toEqual(saved);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        amount_cents: 499,
        merchant_raw: 'SQ *TIM HORTONS #1234 TORONTO ON',
        merchant_clean: 'tim hortons',
        category_id: 'cat-1',
        source: 'manual',
        category_source: 'user',
        note: 'latte',
        dedupe_hash: expect.any(String),
      }),
    );
  });
});

describe('updateTransaction', () => {
  it('refills merchant_clean when merchant_raw is patched', async () => {
    const saved = { id: 'tx1', merchant_clean: 'starbucks' };
    const single = jest.fn().mockResolvedValue({ data: saved, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const eq = jest.fn().mockReturnValue({ select });
    const update = jest.fn().mockReturnValue({ eq });
    from.mockReturnValue({ update });

    await updateTransaction('tx1', {
      merchant_raw: 'TST*STARBUCKS VANCOUVER ON',
      amount_cents: 500,
    });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        merchant_raw: 'TST*STARBUCKS VANCOUVER ON',
        merchant_clean: 'starbucks',
        amount_cents: 500,
      }),
    );
  });
});
