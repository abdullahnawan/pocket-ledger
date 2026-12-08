import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import { fetchCategories } from '@/features/categories/categoriesApi';

export const categoriesQueryKey = ['categories'] as const;

export function useCategories() {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: [...categoriesQueryKey, userId],
    queryFn: fetchCategories,
    // RLS returns [] when there is no JWT — wait until the session exists.
    enabled: !authLoading && Boolean(userId),
  });
}
