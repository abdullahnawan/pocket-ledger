import { makeDedupeHash } from '@/features/transactions/dedupeHash';
import type { ParsedImportRow } from '@/features/import/types';
import { supabase } from '@/lib/supabase';
import { normalizeMerchant } from '@/ml/normalize';
import { suggestCategoryForApp, type NamedCategory } from '@/ml/suggestCategoryForApp';
import type { Import, TransactionInsert } from '@/types';

export async function fetchImports(): Promise<Import[]> {
  const { data, error } = await supabase
    .from('imports')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export type ConfirmImportInput = {
  userId: string;
  bank: string;
  fileName: string;
  rows: ParsedImportRow[];
  /** Optional default category for imported spend. */
  categoryId?: string | null;
  /** Used to map model labels → category ids. */
  categories?: NamedCategory[];
};

export type ConfirmImportResult = {
  importRow: Import;
  insertedCount: number;
  skippedCount: number;
};

/**
 * Insert an imports row, then insert transactions.
 * Unique (user_id, dedupe_hash) collisions are skipped (re-import safe).
 */
export async function confirmImport(input: ConfirmImportInput): Promise<ConfirmImportResult> {
  const valid = input.rows.filter(
    (row) => row.errors.length === 0 && row.occurredOn && row.amountCents !== null,
  );

  const { data: importRow, error: importError } = await supabase
    .from('imports')
    .insert({
      user_id: input.userId,
      bank: input.bank,
      file_name: input.fileName,
      row_count: valid.length,
      inserted_count: 0,
      skipped_count: 0,
    })
    .select('*')
    .single();

  if (importError) {
    throw importError;
  }

  let insertedCount = 0;
  let skippedCount = 0;

  for (const row of valid) {
    const suggestion =
      input.categories && input.categories.length > 0
        ? suggestCategoryForApp(row.merchantRaw, row.amountCents!, input.categories)
        : null;
    const categoryId = suggestion?.categoryId ?? input.categoryId ?? null;
    const payload: TransactionInsert = {
      user_id: input.userId,
      occurred_on: row.occurredOn!,
      amount_cents: row.amountCents!,
      merchant_raw: row.merchantRaw,
      merchant_clean: suggestion?.merchantClean || normalizeMerchant(row.merchantRaw) || null,
      category_id: categoryId,
      note: null,
      source: 'csv',
      import_id: importRow.id,
      dedupe_hash: makeDedupeHash({
        occurredOn: row.occurredOn!,
        amountCents: row.amountCents!,
        merchantRaw: row.merchantRaw,
        occurrenceIndex: row.occurrenceIndex,
      }),
      category_source: suggestion?.categoryId ? 'model' : 'user',
      model_suggested_category_id: suggestion?.categoryId ?? null,
      model_confidence: suggestion?.confidence ?? null,
    };

    const { error } = await supabase.from('transactions').insert(payload);
    if (error) {
      // Postgres unique_violation
      if (error.code === '23505') {
        skippedCount += 1;
        continue;
      }
      throw error;
    }
    insertedCount += 1;
  }

  const { data: updated, error: updateError } = await supabase
    .from('imports')
    .update({ inserted_count: insertedCount, skipped_count: skippedCount })
    .eq('id', importRow.id)
    .select('*')
    .single();

  if (updateError) {
    throw updateError;
  }

  return {
    importRow: updated,
    insertedCount,
    skippedCount,
  };
}
