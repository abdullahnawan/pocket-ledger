import { confirmImport } from '@/features/import/importsApi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

describe('confirmImport', () => {
  it('skips duplicate dedupe hashes on re-import', async () => {
    const importRow = {
      id: 'imp-1',
      user_id: 'u1',
      bank: 'td',
      file_name: 'td.csv',
      row_count: 1,
      inserted_count: 0,
      skipped_count: 0,
    };

    const importSingle = jest.fn().mockResolvedValue({ data: importRow, error: null });
    const importSelect = jest.fn().mockReturnValue({ single: importSingle });
    const importInsert = jest.fn().mockReturnValue({ select: importSelect });

    const txInsert = jest
      .fn()
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: null, error: { code: '23505', message: 'duplicate' } });

    const updated = { ...importRow, inserted_count: 1, skipped_count: 1 };
    const updateSingle = jest.fn().mockResolvedValue({ data: updated, error: null });
    const updateSelect = jest.fn().mockReturnValue({ single: updateSingle });
    const updateEq = jest.fn().mockReturnValue({ select: updateSelect });
    const update = jest.fn().mockReturnValue({ eq: updateEq });

    from.mockImplementation((table: string) => {
      if (table === 'imports') {
        return { insert: importInsert, update };
      }
      return { insert: txInsert };
    });

    const row = {
      rowNumber: 2,
      occurredOn: '2026-12-01',
      amountCents: 450,
      merchantRaw: 'TIM HORTONS',
      occurrenceIndex: 0,
      errors: [] as string[],
    };

    const first = await confirmImport({
      userId: 'u1',
      bank: 'td',
      fileName: 'td.csv',
      rows: [row],
    });
    expect(first.insertedCount).toBe(1);
    expect(first.skippedCount).toBe(0);
    expect(txInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        merchant_raw: 'TIM HORTONS',
        merchant_clean: 'tim hortons',
        source: 'csv',
      }),
    );

    // Reset import insert mock for second call
    importSingle.mockResolvedValue({ data: { ...importRow, id: 'imp-2' }, error: null });
    updateSingle.mockResolvedValue({
      data: { ...importRow, id: 'imp-2', inserted_count: 0, skipped_count: 1 },
      error: null,
    });

    const second = await confirmImport({
      userId: 'u1',
      bank: 'td',
      fileName: 'td.csv',
      rows: [row],
    });
    expect(second.insertedCount).toBe(0);
    expect(second.skippedCount).toBe(1);
  });
});
