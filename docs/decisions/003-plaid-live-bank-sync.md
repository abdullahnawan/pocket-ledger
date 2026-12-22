# ADR-003: Add Plaid live bank sync alongside CSV import

## Status
Accepted

## Date
2026-12-09

## Context
v1 deliberately had **no live bank connection** (CSV only). After shipping CSV import, Abdullah wants near-automatic capture of purchases (including Apple Pay as they appear on the card). There is no Apple Pay notification API on iOS. The workable path is syncing transactions after the bank posts them.

Plaid supports Canadian institutions (`country_codes: ['CA']`) and the Transactions product.

## Decision
Add **Plaid Link + Transactions sync** as an optional path next to CSV import.

- Secrets (`PLAID_CLIENT_ID`, `PLAID_SECRET`) live only in Supabase Edge Function secrets — never in the Expo app or `EXPO_PUBLIC_*`.
- `access_token` is stored server-side; the authenticated client cannot read that column.
- First ship target: **web Link** on the Vercel phone preview. Native Link needs an EAS development build (not Expo Go).
- Imported Plaid rows use `source = 'plaid'` and the existing `dedupe_hash` unique constraint so CSV re-imports and Plaid syncs do not double-count.
- Sandbox first; Production / Development Plaid environments only after Sandbox works end to end.

## Alternatives Considered

### Stay CSV-only
- Pros: Simpler, already shipped.
- Cons: No near-auto capture; Abdullah asked for sync.
- Rejected for the next increment; CSV remains available.

### Flinks
- Pros: Canada-focused.
- Cons: Same class of integration; Plaid has clearer Expo/RN docs for this stack.
- Rejected for now; revisit only if Plaid CA coverage is insufficient.

### Android notification scraping
- Pros: Feels instant.
- Cons: Not iOS; fragile; poor App Store / Play policy fit.
- Rejected.

## Consequences
- New tables / Edge Functions / Connect Bank UI.
- CLAUDE.md “no Plaid” wording is superseded by this ADR.
- Portfolio story: CSV + optional live sync; still no Apple Pay hook.
