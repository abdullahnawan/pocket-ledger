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

## Not done yet (next slices)
- Sync transactions from Plaid into `transactions` (`source = 'plaid'`) with `dedupe_hash`
- Webhook / pull-to-refresh sync
- Native Link via EAS development build (`react-native-plaid-link-sdk`)

## Important limits
- This is **not** an Apple Pay hook. Apple Pay purchases appear after the bank posts the card charge.
- Expo Go cannot run native Plaid Link.
