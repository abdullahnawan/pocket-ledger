/**
 * Home pull-to-refresh: sync linked banks (if any), then reload transactions.
 * Sync errors do not block the local refetch.
 */
export async function refreshHomeWithPlaid(input: {
  hasLinkedBank: boolean;
  syncPlaid: () => Promise<unknown>;
  refetchTransactions: () => Promise<unknown>;
}): Promise<void> {
  if (input.hasLinkedBank) {
    try {
      await input.syncPlaid();
    } catch {
      // Keep going — user still gets a local refetch.
    }
  }
  await input.refetchTransactions();
}
