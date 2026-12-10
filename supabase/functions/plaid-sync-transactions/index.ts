import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createClient } from "jsr:@supabase/supabase-js@2";

import {
  plaidWebhookUrl,
  syncPlaidItem,
  type PlaidItemRow,
  type SyncSummary,
} from "./syncItem.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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
    const plaidEnv = Deno.env.get("PLAID_ENV") ?? "sandbox";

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

    const body =
      req.method === "POST" && req.headers.get("content-type")?.includes("json")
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

    const webhookUrl = plaidWebhookUrl(supabaseUrl);
    const summaries: SyncSummary[] = [];

    for (const item of plaidItems) {
      summaries.push(
        await syncPlaidItem({
          admin,
          item,
          userId: user.id,
          clientId: plaidClientId,
          secret: plaidSecret,
          plaidEnv,
          webhookUrl,
        }),
      );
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
