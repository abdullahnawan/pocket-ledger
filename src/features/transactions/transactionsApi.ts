import { makeDedupeHash } from '@/features/transactions/dedupeHash';
import { supabase } from '@/lib/supabase';
import type { Transaction, TransactionInsert, TransactionUpdate } from '@/types';

export type NewManualPurchase = {
  userId: string;
  occurredOn: string;
  amountCents: number;
  merchantRaw: string;
  categoryId: string;
  note?: string;
  occurrenceIndex?: number;
};

export async function fetchTransactions(): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('occurred_on', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function fetchTransaction(id: string): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function insertManualPurchase(input: NewManualPurchase): Promise<Transaction> {
  const row: TransactionInsert = {
    user_id: input.userId,
    occurred_on: input.occurredOn,
    amount_cents: input.amountCents,
    merchant_raw: input.merchantRaw.trim(),
    merchant_clean: null,
    category_id: input.categoryId,
    note: input.note?.trim() || null,
    source: 'manual',
    import_id: null,
    dedupe_hash: makeDedupeHash({
      occurredOn: input.occurredOn,
      amountCents: input.amountCents,
      merchantRaw: input.merchantRaw,
      occurrenceIndex: input.occurrenceIndex ?? 0,
    }),
    category_source: 'user',
    model_suggested_category_id: null,
    model_confidence: null,
  };

  const { data, error } = await supabase.from('transactions').insert(row).select('*').single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateTransaction(
  id: string,
  patch: TransactionUpdate,
): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from('transactions').delete().eq('id', id);

  if (error) {
    throw error;
  }
}
