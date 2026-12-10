import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

import {
  assignPlaidOccurrenceIndexes,
  type PlaidTransactionLike,
} from "./plaidMap.ts";

export type PlaidItemRow = {
  id: string;
  user_id: string;
  item_id: string;
  access_token: string;
  sync_cursor: string | null;
  institution_name: string | null;
};

export type SyncSummary = {
  plaid_item_id: string;
  institution_name: string | null;
  added: number;
  modified: number;
  removed: number;
  skipped_duplicates: number;
};

function plaidBaseUrl(env: string): string {
  if (env === "production") return "https://production.plaid.com";
  if (env === "development") return "https://development.plaid.com";
  return "https://sandbox.plaid.com";
}

export async function fetchPlaidSyncPages(input: {
  accessToken: string;
  cursor: string | null;
  clientId: string;
  secret: string;
  plaidEnv: string;
}): Promise<{
  added: PlaidTransactionLike[];
  modified: PlaidTransactionLike[];
  removedIds: string[];
  nextCursor: string;
}> {
  let cursor = input.cursor ?? "";
  const added: PlaidTransactionLike[] = [];
  const modified: PlaidTransactionLike[] = [];
  const removedIds: string[] = [];
  let hasMore = true;

  while (hasMore) {
    const res = await fetch(`${plaidBaseUrl(input.plaidEnv)}/transactions/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: input.clientId,
        secret: input.secret,
        access_token: input.accessToken,
        cursor,
        count: 500,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error_message ?? "Plaid transactions/sync failed.");
    }

    added.push(...(json.added ?? []));
    modified.push(...(json.modified ?? []));
    for (const row of json.removed ?? []) {
      if (row?.transaction_id) removedIds.push(row.transaction_id);
    }

    hasMore = Boolean(json.has_more);
    cursor = json.next_cursor ?? cursor;
  }

  return { added, modified, removedIds, nextCursor: cursor };
}

export async function ensureItemWebhook(input: {
  accessToken: string;
  webhookUrl: string;
  clientId: string;
  secret: string;
  plaidEnv: string;
}): Promise<void> {
  const res = await fetch(`${plaidBaseUrl(input.plaidEnv)}/item/webhook/update`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: input.clientId,
      secret: input.secret,
      access_token: input.accessToken,
      webhook: input.webhookUrl,
    }),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json?.error_message ?? "Plaid item/webhook/update failed.");
  }
}

export async function syncPlaidItem(input: {
  admin: SupabaseClient;
  item: PlaidItemRow;
  userId: string;
  clientId: string;
  secret: string;
  plaidEnv: string;
  webhookUrl?: string | null;
}): Promise<SyncSummary> {
  if (input.webhookUrl) {
    try {
      await ensureItemWebhook({
        accessToken: input.item.access_token,
        webhookUrl: input.webhookUrl,
        clientId: input.clientId,
        secret: input.secret,
        plaidEnv: input.plaidEnv,
      });
    } catch {
      // Non-fatal: sync should still run if webhook registration fails.
    }
  }

  const page = await fetchPlaidSyncPages({
    accessToken: input.item.access_token,
    cursor: input.item.sync_cursor,
    clientId: input.clientId,
    secret: input.secret,
    plaidEnv: input.plaidEnv,
  });

  const mappedAdded = assignPlaidOccurrenceIndexes(page.added);
  const mappedModified = assignPlaidOccurrenceIndexes(page.modified);

  let addedCount = 0;
  let modifiedCount = 0;
  let skipped = 0;
  let removedCount = 0;

  for (const row of mappedAdded) {
    const { data: existing } = await input.admin
      .from("transactions")
      .select("id")
      .eq("user_id", input.userId)
      .eq("plaid_transaction_id", row.plaidTransactionId)
      .maybeSingle();

    if (existing) {
      const { error } = await input.admin
        .from("transactions")
        .update({
          occurred_on: row.occurredOn,
          amount_cents: row.amountCents,
          merchant_raw: row.merchantRaw,
          dedupe_hash: row.dedupeHash,
        })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      modifiedCount += 1;
      continue;
    }

    const { error } = await input.admin.from("transactions").insert({
      user_id: input.userId,
      occurred_on: row.occurredOn,
      amount_cents: row.amountCents,
      merchant_raw: row.merchantRaw,
      merchant_clean: null,
      category_id: null,
      note: null,
      source: "plaid",
      import_id: null,
      plaid_transaction_id: row.plaidTransactionId,
      dedupe_hash: row.dedupeHash,
      category_source: "user",
      model_suggested_category_id: null,
      model_confidence: null,
    });

    if (error) {
      if (error.code === "23505") {
        skipped += 1;
        continue;
      }
      throw new Error(error.message);
    }
    addedCount += 1;
  }

  for (const row of mappedModified) {
    const { data: existing } = await input.admin
      .from("transactions")
      .select("id")
      .eq("user_id", input.userId)
      .eq("plaid_transaction_id", row.plaidTransactionId)
      .maybeSingle();

    if (existing) {
      const { error } = await input.admin
        .from("transactions")
        .update({
          occurred_on: row.occurredOn,
          amount_cents: row.amountCents,
          merchant_raw: row.merchantRaw,
          dedupe_hash: row.dedupeHash,
        })
        .eq("id", existing.id);
      if (error) {
        if (error.code === "23505") {
          skipped += 1;
          continue;
        }
        throw new Error(error.message);
      }
      modifiedCount += 1;
    } else {
      const { error } = await input.admin.from("transactions").insert({
        user_id: input.userId,
        occurred_on: row.occurredOn,
        amount_cents: row.amountCents,
        merchant_raw: row.merchantRaw,
        merchant_clean: null,
        category_id: null,
        note: null,
        source: "plaid",
        import_id: null,
        plaid_transaction_id: row.plaidTransactionId,
        dedupe_hash: row.dedupeHash,
        category_source: "user",
        model_suggested_category_id: null,
        model_confidence: null,
      });
      if (error) {
        if (error.code === "23505") {
          skipped += 1;
          continue;
        }
        throw new Error(error.message);
      }
      addedCount += 1;
    }
  }

  if (page.removedIds.length > 0) {
    const { data: deleted, error } = await input.admin
      .from("transactions")
      .delete()
      .eq("user_id", input.userId)
      .eq("source", "plaid")
      .in("plaid_transaction_id", page.removedIds)
      .select("id");
    if (error) throw new Error(error.message);
    removedCount = deleted?.length ?? 0;
  }

  const { error: cursorError } = await input.admin
    .from("plaid_items")
    .update({
      sync_cursor: page.nextCursor,
      last_synced_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      status: "active",
    })
    .eq("id", input.item.id)
    .eq("user_id", input.userId);

  if (cursorError) throw new Error(cursorError.message);

  return {
    plaid_item_id: input.item.id,
    institution_name: input.item.institution_name,
    added: addedCount,
    modified: modifiedCount,
    removed: removedCount,
    skipped_duplicates: skipped,
  };
}

export function plaidWebhookUrl(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/$/, "")}/functions/v1/plaid-webhook`;
}
