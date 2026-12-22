/** Shared parser for Plaid TRANSACTIONS / SYNC_UPDATES_AVAILABLE payloads. */

export type PlaidSyncWebhook = {
  itemId: string;
};

export function parsePlaidSyncWebhook(body: unknown): PlaidSyncWebhook | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const record = body as Record<string, unknown>;
  if (record.webhook_type !== 'TRANSACTIONS') {
    return null;
  }
  if (record.webhook_code !== 'SYNC_UPDATES_AVAILABLE') {
    return null;
  }
  if (typeof record.item_id !== 'string' || record.item_id.length === 0) {
    return null;
  }
  return { itemId: record.item_id };
}
