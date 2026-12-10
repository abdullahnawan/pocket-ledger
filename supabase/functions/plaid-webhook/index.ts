import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createClient } from "jsr:@supabase/supabase-js@2";
import { decodeProtectedHeader, importJWK, jwtVerify } from "npm:jose@5.9.6";

import { syncPlaidItem, type PlaidItemRow } from "./syncItem.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, plaid-verification",
};

function plaidBaseUrl(env: string): string {
  if (env === "production") return "https://production.plaid.com";
  if (env === "development") return "https://development.plaid.com";
  return "https://sandbox.plaid.com";
}

function parseSyncWebhook(body: unknown): { itemId: string } | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (record.webhook_type !== "TRANSACTIONS") return null;
  if (record.webhook_code !== "SYNC_UPDATES_AVAILABLE") return null;
  if (typeof record.item_id !== "string" || record.item_id.length === 0) return null;
  return { itemId: record.item_id };
}

async function sha256Hex(rawBody: string): Promise<string> {
  const data = new TextEncoder().encode(rawBody);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyPlaidWebhook(input: {
  rawBody: string;
  verificationJwt: string;
  clientId: string;
  secret: string;
  plaidEnv: string;
}): Promise<boolean> {
  const header = decodeProtectedHeader(input.verificationJwt);
  if (header.alg !== "ES256" || typeof header.kid !== "string") {
    return false;
  }

  const keyRes = await fetch(`${plaidBaseUrl(input.plaidEnv)}/webhook_verification_key/get`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: input.clientId,
      secret: input.secret,
      key_id: header.kid,
    }),
  });
  const keyJson = await keyRes.json();
  if (!keyRes.ok || !keyJson.key) {
    return false;
  }

  const key = await importJWK(keyJson.key, "ES256");
  const { payload } = await jwtVerify(input.verificationJwt, key, {
    algorithms: ["ES256"],
    maxTokenAge: "5 minutes",
  });

  const expected = payload.request_body_sha256;
  if (typeof expected !== "string") return false;
  const actual = await sha256Hex(input.rawBody);
  return expected === actual;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const plaidClientId = Deno.env.get("PLAID_CLIENT_ID");
    const plaidSecret = Deno.env.get("PLAID_SECRET");
    const plaidEnv = Deno.env.get("PLAID_ENV") ?? "sandbox";

    if (!supabaseUrl || !serviceRoleKey || !plaidClientId || !plaidSecret) {
      return new Response(JSON.stringify({ error: "Server is missing Plaid or Supabase config." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rawBody = await req.text();
    const verificationJwt =
      req.headers.get("Plaid-Verification") ?? req.headers.get("plaid-verification");

    if (!verificationJwt) {
      return new Response(JSON.stringify({ error: "Missing Plaid-Verification header." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const verified = await verifyPlaidWebhook({
      rawBody,
      verificationJwt,
      clientId: plaidClientId,
      secret: plaidSecret,
      plaidEnv,
    });
    if (!verified) {
      return new Response(JSON.stringify({ error: "Invalid Plaid webhook signature." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = parseSyncWebhook(body);
    if (!parsed) {
      // Acknowledge unrelated Plaid webhooks so they are not retried forever.
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: item, error: itemError } = await admin
      .from("plaid_items")
      .select("id, user_id, item_id, access_token, sync_cursor, institution_name")
      .eq("item_id", parsed.itemId)
      .eq("status", "active")
      .maybeSingle();

    if (itemError) {
      return new Response(JSON.stringify({ error: itemError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!item) {
      return new Response(JSON.stringify({ error: "Unknown Plaid item." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const summary = await syncPlaidItem({
      admin,
      item: item as PlaidItemRow,
      userId: (item as PlaidItemRow).user_id,
      clientId: plaidClientId,
      secret: plaidSecret,
      plaidEnv,
      webhookUrl: null,
    });

    return new Response(JSON.stringify({ ok: true, summary }), {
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
