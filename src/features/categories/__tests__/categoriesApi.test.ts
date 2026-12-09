import {
  archiveCategory,
  createCategory,
  fetchCategories,
  updateCategory,
} from '@/features/categories/categoriesApi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

function mockSelectChain(result: { data: unknown; error: unknown }) {
  const order = jest.fn().mockResolvedValue(result);
  const eq = jest.fn().mockReturnValue({ order });
  const select = jest.fn().mockReturnValue({ eq });
  from.mockReturnValue({ select });
}

describe('fetchCategories', () => {
  it('returns active categories ordered by name', async () => {
    const rows = [{ id: '1', name: 'Food', is_archived: false }];
    mockSelectChain({ data: rows, error: null });

    await expect(fetchCategories()).resolves.toEqual(rows);
    expect(from).toHaveBeenCalledWith('categories');
  });

  it('throws when supabase returns an error', async () => {
    mockSelectChain({ data: null, error: { message: 'boom' } });
    await expect(fetchCategories()).rejects.toEqual({ message: 'boom' });
  });
});

describe('createCategory', () => {
  it('inserts a trimmed category', async () => {
    const row = { id: 'c1', name: 'Pets' };
    const single = jest.fn().mockResolvedValue({ data: row, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const insert = jest.fn().mockReturnValue({ select });
    from.mockReturnValue({ insert });

    await expect(
      createCategory({ userId: 'u1', name: '  Pets  ', color: '#208AEF' }),
    ).resolves.toEqual(row);
    expect(insert).toHaveBeenCalledWith({
      user_id: 'u1',
      name: 'Pets',
      color: '#208AEF',
      icon: 'tag',
      is_archived: false,
    });
  });

  it('rejects a blank name', async () => {
    await expect(createCategory({ userId: 'u1', name: '  ', color: '#208AEF' })).rejects.toThrow(
      'Category name is required.',
    );
  });
});

describe('updateCategory / archiveCategory', () => {
  it('updates name and color', async () => {
    const row = { id: 'c1', name: 'Groceries' };
    const single = jest.fn().mockResolvedValue({ data: row, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const eq = jest.fn().mockReturnValue({ select });
    const update = jest.fn().mockReturnValue({ eq });
    from.mockReturnValue({ update });

    await expect(updateCategory('c1', { name: ' Groceries ', color: '#16a34a' })).resolves.toEqual(
      row,
    );
    expect(update).toHaveBeenCalledWith({ name: 'Groceries', color: '#16a34a' });
  });

  it('archives a category', async () => {
    const row = { id: 'c1', is_archived: true };
    const single = jest.fn().mockResolvedValue({ data: row, error: null });
    const select = jest.fn().mockReturnValue({ single });
    const eq = jest.fn().mockReturnValue({ select });
    const update = jest.fn().mockReturnValue({ eq });
    from.mockReturnValue({ update });

    await expect(archiveCategory('c1')).resolves.toEqual(row);
    expect(update).toHaveBeenCalledWith({ is_archived: true });
  });
});
