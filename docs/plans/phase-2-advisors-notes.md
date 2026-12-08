# Phase 2 — advisor notes (2026-12-08)

After categories, transactions, budgets, and imports migrations:

## Security

| Finding | Action |
|---------|--------|
| Leaked password protection disabled | **Dashboard only.** Enable in Supabase Auth → Providers / Password security ([docs](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)). Not fixable via SQL migration. |

Schema RLS and SECURITY DEFINER execute grants are clean.

## Performance

| Finding | Action |
|---------|--------|
| Unused indexes (INFO) | Expected on empty tables. Keep — they match query patterns for month lists and category joins. |
