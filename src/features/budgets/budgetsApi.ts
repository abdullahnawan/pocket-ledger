import { supabase } from '@/lib/supabase';
import type { Budget } from '@/types';

/** Convert YYYY-MM → first-of-month date string YYYY-MM-01. */
export function monthKeyToBudgetMonth(monthKey: string): string {
  return `${monthKey}-01`;
}

export async function fetchBudgetsForMonth(monthKey: string): Promise<Budget[]> {
  const month = monthKeyToBudgetMonth(monthKey);
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .eq('month', month)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function upsertBudget(input: {
  userId: string;
  categoryId: string;
  monthKey: string;
  limitCents: number;
}): Promise<Budget> {
  if (input.limitCents < 0 || !Number.isInteger(input.limitCents)) {
    throw new Error('Budget must be a non-negative whole-cent amount.');
  }

  const row = {
    user_id: input.userId,
    category_id: input.categoryId,
    month: monthKeyToBudgetMonth(input.monthKey),
    limit_cents: input.limitCents,
  };

  const { data, error } = await supabase
    .from('budgets')
    .upsert(row, { onConflict: 'user_id,category_id,month' })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteBudget(id: string): Promise<void> {
  const { error } = await supabase.from('budgets').delete().eq('id', id);
  if (error) {
    throw error;
  }
}
