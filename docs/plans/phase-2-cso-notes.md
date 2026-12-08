# Phase 2 — light CSO notes (2026-12-08)

Scope: auth + RLS for categories, transactions, budgets, imports.

## Findings

| Area | Status |
|------|--------|
| RLS on all four tables | Pass — `(select auth.uid()) = user_id` |
| Category ownership on write | Pass — insert/update checks category belongs to user |
| SECURITY DEFINER signup trigger | Pass — EXECUTE revoked from anon/authenticated |
| Client uses publishable key only | Pass |
| Leaked-password protection | Open — enable in Supabase Auth dashboard |

No code blockers for shipping the manual-entry UI on top of this schema.
