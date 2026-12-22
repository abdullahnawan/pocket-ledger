import { refreshHomeWithPlaid } from '@/features/plaid/refreshHomeWithPlaid';

describe('refreshHomeWithPlaid', () => {
  it('syncs Plaid then refetches transactions when a bank is linked', async () => {
    const calls: string[] = [];
    await refreshHomeWithPlaid({
      hasLinkedBank: true,
      syncPlaid: async () => {
        calls.push('sync');
      },
      refetchTransactions: async () => {
        calls.push('refetch');
      },
    });
    expect(calls).toEqual(['sync', 'refetch']);
  });

  it('skips sync when no bank is linked and still refetches', async () => {
    const syncPlaid = jest.fn();
    const refetchTransactions = jest.fn().mockResolvedValue(undefined);
    await refreshHomeWithPlaid({
      hasLinkedBank: false,
      syncPlaid,
      refetchTransactions,
    });
    expect(syncPlaid).not.toHaveBeenCalled();
    expect(refetchTransactions).toHaveBeenCalledTimes(1);
  });

  it('still refetches when Plaid sync fails', async () => {
    const refetchTransactions = jest.fn().mockResolvedValue(undefined);
    await refreshHomeWithPlaid({
      hasLinkedBank: true,
      syncPlaid: async () => {
        throw new Error('Plaid down');
      },
      refetchTransactions,
    });
    expect(refetchTransactions).toHaveBeenCalledTimes(1);
  });
});
