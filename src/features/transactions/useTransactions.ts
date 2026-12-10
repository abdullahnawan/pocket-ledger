import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import {
  deleteTransaction,
  fetchTransaction,
  fetchTransactions,
  insertManualPurchase,
  updateTransaction,
  type NewManualPurchase,
} from '@/features/transactions/transactionsApi';
import type { Transaction, TransactionUpdate } from '@/types';

export const transactionsQueryKey = ['transactions'] as const;

export function useTransactions() {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery<Transaction[]>({
    queryKey: [...transactionsQueryKey, userId],
    queryFn: fetchTransactions,
    enabled: !authLoading && Boolean(userId),
  });
}

export function useTransaction(id: string | undefined) {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: [...transactionsQueryKey, userId, id],
    queryFn: () => fetchTransaction(id!),
    enabled: !authLoading && Boolean(userId) && Boolean(id),
  });
}

export function useCreatePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NewManualPurchase) => insertManualPurchase(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: transactionsQueryKey });
    },
  });
}

export function useUpdatePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TransactionUpdate }) =>
      updateTransaction(id, patch),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: transactionsQueryKey });
    },
  });
}

export function useDeletePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: transactionsQueryKey });
    },
  });
}
