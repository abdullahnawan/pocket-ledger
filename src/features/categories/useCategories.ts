import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import {
  archiveCategory,
  createCategory,
  fetchCategories,
  updateCategory,
} from '@/features/categories/categoriesApi';
import type { Category } from '@/types';

export const categoriesQueryKey = ['categories'] as const;

export function useCategories() {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery<Category[]>({
    queryKey: [...categoriesQueryKey, userId],
    queryFn: fetchCategories,
    // RLS returns [] when there is no JWT — wait until the session exists.
    enabled: !authLoading && Boolean(userId),
  });
}

function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: categoriesQueryKey });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  const { session } = useAuth();

  return useMutation({
    mutationFn: (input: { name: string; color: string; icon?: string }) => {
      if (!session?.user.id) {
        throw new Error('Sign in required.');
      }
      return createCategory({ userId: session.user.id, ...input });
    },
    onSuccess: async () => {
      await invalidate();
    },
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();

  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: { name?: string; color?: string; icon?: string };
    }) => updateCategory(id, patch),
    onSuccess: async () => {
      await invalidate();
    },
  });
}

export function useArchiveCategory() {
  const invalidate = useInvalidateCategories();

  return useMutation({
    mutationFn: (id: string) => archiveCategory(id),
    onSuccess: async () => {
      await invalidate();
    },
  });
}
