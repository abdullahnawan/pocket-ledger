import { useQuery } from '@tanstack/react-query';

import { fetchCategories } from '@/features/categories/categoriesApi';

export const categoriesQueryKey = ['categories'] as const;

export function useCategories() {
  return useQuery({
    queryKey: categoriesQueryKey,
    queryFn: fetchCategories,
  });
}
