import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import {
  createPlaidLinkToken,
  exchangePlaidPublicToken,
  fetchPlaidItems,
} from '@/features/plaid/plaidApi';

export const plaidItemsQueryKey = ['plaid_items'] as const;

export function usePlaidItems() {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: [...plaidItemsQueryKey, userId],
    queryFn: fetchPlaidItems,
    enabled: !authLoading && Boolean(userId),
  });
}

export function useCreatePlaidLinkToken() {
  return useMutation({
    mutationFn: createPlaidLinkToken,
  });
}

export function useExchangePlaidPublicToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: exchangePlaidPublicToken,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: plaidItemsQueryKey });
    },
  });
}
