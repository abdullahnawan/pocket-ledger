import { parsePlaidSyncWebhook } from '@/features/plaid/plaidWebhook';

describe('parsePlaidSyncWebhook', () => {
  it('accepts SYNC_UPDATES_AVAILABLE with item_id', () => {
    expect(
      parsePlaidSyncWebhook({
        webhook_type: 'TRANSACTIONS',
        webhook_code: 'SYNC_UPDATES_AVAILABLE',
        item_id: 'item_abc',
      }),
    ).toEqual({ itemId: 'item_abc' });
  });

  it('rejects unrelated webhook codes', () => {
    expect(
      parsePlaidSyncWebhook({
        webhook_type: 'TRANSACTIONS',
        webhook_code: 'DEFAULT_UPDATE',
        item_id: 'item_abc',
      }),
    ).toBeNull();
  });

  it('rejects missing item_id', () => {
    expect(
      parsePlaidSyncWebhook({
        webhook_type: 'TRANSACTIONS',
        webhook_code: 'SYNC_UPDATES_AVAILABLE',
      }),
    ).toBeNull();
  });
});
