import { supabase } from '@/lib/supabase';
import type { Category } from '@/types';

export const CATEGORY_COLOR_OPTIONS = [
  '#E85D04',
  '#0077B6',
  '#6A4C93',
  '#2A9D8F',
  '#E9C46A',
  '#F4A261',
  '#E76F51',
  '#6C757D',
  '#208AEF',
  '#16a34a',
] as const;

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

export async function createCategory(input: {
  userId: string;
  name: string;
  color: string;
  icon?: string;
}): Promise<Category> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Category name is required.');
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: input.userId,
      name,
      color: input.color,
      icon: input.icon?.trim() || 'tag',
      is_archived: false,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateCategory(
  id: string,
  patch: { name?: string; color?: string; icon?: string },
): Promise<Category> {
  const next: { name?: string; color?: string; icon?: string } = {};
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) {
      throw new Error('Category name is required.');
    }
    next.name = name;
  }
  if (patch.color !== undefined) {
    next.color = patch.color;
  }
  if (patch.icon !== undefined) {
    next.icon = patch.icon.trim() || 'tag';
  }

  const { data, error } = await supabase
    .from('categories')
    .update(next)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function archiveCategory(id: string): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update({ is_archived: true })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
}
