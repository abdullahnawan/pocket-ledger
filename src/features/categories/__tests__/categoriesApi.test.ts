import { fetchCategories } from '@/features/categories/categoriesApi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

describe('fetchCategories', () => {
  it('returns active categories ordered by name', async () => {
    const rows = [{ id: '1', name: 'Food', is_archived: false }];
    const order = jest.fn().mockResolvedValue({ data: rows, error: null });
    const eq = jest.fn().mockReturnValue({ order });
    const select = jest.fn().mockReturnValue({ eq });
    from.mockReturnValue({ select });

    await expect(fetchCategories()).resolves.toEqual(rows);
    expect(from).toHaveBeenCalledWith('categories');
    expect(eq).toHaveBeenCalledWith('is_archived', false);
  });

  it('throws when supabase returns an error', async () => {
    const order = jest.fn().mockResolvedValue({ data: null, error: { message: 'boom' } });
    const eq = jest.fn().mockReturnValue({ order });
    const select = jest.fn().mockReturnValue({ eq });
    from.mockReturnValue({ select });

    await expect(fetchCategories()).rejects.toEqual({ message: 'boom' });
  });
});
