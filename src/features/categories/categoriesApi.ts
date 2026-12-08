import { supabase } from '@/lib/supabase';
import type { Category } from '@/types';

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_archived', false)
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}
