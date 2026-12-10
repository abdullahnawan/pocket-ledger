import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createClient } from "jsr:@supabase/supabase-js@2";

import {
  assignPlaidOccurrenceIndexes,
  type PlaidTransactionLike,
} from "./plaidMap.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function plaidBaseUrl(): string {
  const env = Deno.env.get("PLAID_ENV") ?? "sandbox";
  if (env === "production") return "https://production.plaid.com";
  if (env === "development") return "https://development.plaid.com";
  return "https://sandbox.plaid.com";
}

type PlaidItemRow = {
  id: string;
  user_id: string;
  item_id: string;
  access_token: string;
  sync_cursor: string | null;
  institution_name: string | null;
};

type SyncSummary = {
  plaid_item_id: string;
  institution_name: string | null;
  added: number;
  modified: number;
  removed: number;
  skipped_duplicates: number;
};

async function fetchPlaidSyncPages(input: {
  accessToken: string;
  cursor: string | null;
  clientId: string;
  secret: string;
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
    const res = await fetch(`${plaidBaseUrl()}/transactions/sync`, {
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const plaidClientId = Deno.env.get("PLAID_CLIENT_ID");
    const plaidSecret = Deno.env.get("PLAID_SECRET");

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey || !plaidClientId || !plaidSecret) {
      return new Response(JSON.stringify({ error: "Server is missing Plaid or Supabase config." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = req.method === "POST" && req.headers.get("content-type")?.includes("json")
      ? ((await req.json().catch(() => ({}))) as { plaid_item_id?: string })
      : {};

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    let itemsQuery = admin
      .from("plaid_items")
      .select("id, user_id, item_id, access_token, sync_cursor, institution_name")
      .eq("user_id", user.id)
      .eq("status", "active");

    if (body.plaid_item_id) {
      itemsQuery = itemsQuery.eq("id", body.plaid_item_id);
    }

    const { data: items, error: itemsError } = await itemsQuery;
    if (itemsError) {
      return new Response(JSON.stringify({ error: itemsError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const plaidItems = (items ?? []) as PlaidItemRow[];
    if (plaidItems.length === 0) {
      return new Response(JSON.stringify({ error: "No linked banks to sync." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const summaries: SyncSummary[] = [];

    for (const item of plaidItems) {
      const page = await fetchPlaidSyncPages({
        accessToken: item.access_token,
        cursor: item.sync_cursor,
        clientId: plaidClientId,
        secret: plaidSecret,
      });

      const mappedAdded = assignPlaidOccurrenceIndexes(page.added);
      const mappedModified = assignPlaidOccurrenceIndexes(page.modified);

      let addedCount = 0;
      let modifiedCount = 0;
      let skipped = 0;
      let removedCount = 0;

      for (const row of mappedAdded) {
        const { data: existing } = await admin
          .from("transactions")
          .select("id")
          .eq("user_id", user.id)
          .eq("plaid_transaction_id", row.plaidTransactionId)
          .maybeSingle();

        if (existing) {
          const { error } = await admin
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

        const { error } = await admin.from("transactions").insert({
          user_id: user.id,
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
        const { data: existing } = await admin
          .from("transactions")
          .select("id")
          .eq("user_id", user.id)
          .eq("plaid_transaction_id", row.plaidTransactionId)
          .maybeSingle();

        if (existing) {
          const { error } = await admin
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
          const { error } = await admin.from("transactions").insert({
            user_id: user.id,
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
        const { data: deleted, error } = await admin
          .from("transactions")
          .delete()
          .eq("user_id", user.id)
          .eq("source", "plaid")
          .in("plaid_transaction_id", page.removedIds)
          .select("id");
        if (error) throw new Error(error.message);
        removedCount = deleted?.length ?? 0;
      }

      const { error: cursorError } = await admin
        .from("plaid_items")
        .update({
          sync_cursor: page.nextCursor,
          last_synced_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: "active",
        })
        .eq("id", item.id)
        .eq("user_id", user.id);

      if (cursorError) throw new Error(cursorError.message);

      summaries.push({
        plaid_item_id: item.id,
        institution_name: item.institution_name,
        added: addedCount,
        modified: modifiedCount,
        removed: removedCount,
        skipped_duplicates: skipped,
      });
    }

    const totals = summaries.reduce(
      (acc, s) => ({
        added: acc.added + s.added,
        modified: acc.modified + s.modified,
        removed: acc.removed + s.removed,
        skipped_duplicates: acc.skipped_duplicates + s.skipped_duplicates,
      }),
      { added: 0, modified: 0, removed: 0, skipped_duplicates: 0 },
    );

    return new Response(JSON.stringify({ summaries, totals }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unexpected error." }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
