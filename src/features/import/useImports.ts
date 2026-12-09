import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import { confirmImport, fetchImports, type ConfirmImportInput } from '@/features/import/importsApi';
import { transactionsQueryKey } from '@/features/transactions/useTransactions';

export const importsQueryKey = ['imports'] as const;

export function useImports() {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: [...importsQueryKey, userId],
    queryFn: fetchImports,
    enabled: !authLoading && Boolean(userId),
  });
}

export function useConfirmImport() {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: (input: Omit<ConfirmImportInput, 'userId'>) => {
      if (!session?.user.id) {
        throw new Error('Sign in required.');
      }
      return confirmImport({ ...input, userId: session.user.id });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: importsQueryKey }),
        queryClient.invalidateQueries({ queryKey: transactionsQueryKey }),
      ]);
    },
  });
}
