import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  deleteTransaction,
  fetchTransaction,
  fetchTransactions,
  insertManualPurchase,
  updateTransaction,
  type NewManualPurchase,
} from '@/features/transactions/transactionsApi';
import type { TransactionUpdate } from '@/types';

export const transactionsQueryKey = ['transactions'] as const;

export function useTransactions() {
  return useQuery({
    queryKey: transactionsQueryKey,
    queryFn: fetchTransactions,
  });
}

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: [...transactionsQueryKey, id],
    queryFn: () => fetchTransaction(id!),
    enabled: Boolean(id),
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
