import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import { fetchBudgetsForMonth, upsertBudget } from '@/features/budgets/budgetsApi';

export const budgetsQueryKey = ['budgets'] as const;

export function useBudgets(monthKey: string) {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: [...budgetsQueryKey, userId, monthKey],
    queryFn: () => fetchBudgetsForMonth(monthKey),
    enabled: !authLoading && Boolean(userId) && Boolean(monthKey),
  });
}

export function useUpsertBudget(monthKey: string) {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: (input: { categoryId: string; limitCents: number }) => {
      if (!session?.user.id) {
        throw new Error('Sign in required.');
      }
      return upsertBudget({
        userId: session.user.id,
        categoryId: input.categoryId,
        monthKey,
        limitCents: input.limitCents,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: budgetsQueryKey });
    },
  });
}
