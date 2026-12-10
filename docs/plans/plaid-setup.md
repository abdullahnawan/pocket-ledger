# Plaid setup (Pocket Ledger)

## What shipped in the first slice
- ADR-003: Plaid allowed alongside CSV
- Table `plaid_items` (access_token not readable by the app role)
- Edge Functions: `plaid-create-link-token`, `plaid-exchange-public-token`
- Screen: **More → Connect bank** (web Link via `react-plaid-link`)

## What you do once
1. Create a free Plaid account: https://dashboard.plaid.com  
2. Copy **Sandbox** `client_id` and `secret`.  
3. In Supabase → Project Settings → Edge Functions → Secrets, add:
   - `PLAID_CLIENT_ID`
   - `PLAID_SECRET`
   - `PLAID_ENV` = `sandbox`
4. Hard-refresh the web app → **More → Connect bank** → use Plaid Sandbox credentials (user/pass from Plaid docs).

## Shipped: transaction sync
- Edge Function `plaid-sync-transactions` uses `/transactions/sync` + cursor
- Rows land in `transactions` with `source = 'plaid'`, `plaid_transaction_id`, and `dedupe_hash`
- Banks screen: sync after connect + **Sync transactions now**

## Shipped: pull-to-refresh + webhook
- Home list: pull to refresh syncs linked banks then reloads transactions
- Edge Function `plaid-webhook` handles `SYNC_UPDATES_AVAILABLE` (JWT verified)
- Link token create + `/item/webhook/update` point at the webhook URL

## Not done yet (next slices)
- Native Link via EAS development build (`react-native-plaid-link-sdk`)

## Important limits
- This is **not** an Apple Pay hook. Apple Pay purchases appear after the bank posts the card charge.
- Expo Go cannot run native Plaid Link.
