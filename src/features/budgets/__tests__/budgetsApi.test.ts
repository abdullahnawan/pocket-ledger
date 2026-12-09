import {
  fetchBudgetsForMonth,
  monthKeyToBudgetMonth,
  upsertBudget,
} from '@/features/budgets/budgetsApi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

describe('monthKeyToBudgetMonth', () => {
  it('appends day 01', () => {
    expect(monthKeyToBudgetMonth('2026-12')).toBe('2026-12-01');
  });
});

describe('fetchBudgetsForMonth', () => {
  it('filters by first-of-month date', async () => {
    const rows = [{ id: 'b1', limit_cents: 5000 }];
    const order = jest.fn().mockResolvedValue({ data: rows, error: null });
    const eq = jest.fn().mockReturnValue({ order });
    const select = jest.fn().mockReturnValue({ eq });
    from.mockReturnValue({ select });

    await expect(fetchBudgetsForMonth('2026-12')).resolves.toEqual(rows);
    expect(eq).toHaveBeenCalledWith('month', '2026-12-01');
  });
});

describe('upsertBudget', () => {
  it('upserts on user/category/month', async () => {
    const row = { id: 'b1', limit_cents: 10000 };
    const single = jest.fn().mockResolvedValue({ data: row, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const upsert = jest.fn().mockReturnValue({ select });
    from.mockReturnValue({ upsert });

    await expect(
      upsertBudget({
        userId: 'u1',
        categoryId: 'c1',
        monthKey: '2026-12',
        limitCents: 10000,
      }),
    ).resolves.toEqual(row);

    expect(upsert).toHaveBeenCalledWith(
      {
        user_id: 'u1',
        category_id: 'c1',
        month: '2026-12-01',
        limit_cents: 10000,
      },
      { onConflict: 'user_id,category_id,month' },
    );
  });

  it('rejects negative limits', async () => {
    await expect(
      upsertBudget({
        userId: 'u1',
        categoryId: 'c1',
        monthKey: '2026-12',
        limitCents: -1,
      }),
    ).rejects.toThrow('Budget must be a non-negative whole-cent amount.');
  });
});
