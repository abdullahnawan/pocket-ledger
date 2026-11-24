# Phase 2 — Data model plan

Branch: `phase-2-data-model`  
Source of truth: CLAUDE.md §6 (already decided)

## Goal

Ownable Postgres tables with RLS so the app can store categories, transactions, budgets, and import history per user.

## When the app is usable (out of scope here, for clarity)

| Milestone | What you can do |
|-----------|-----------------|
| **Now (end of Phase 1)** | Sign up / sign in. No spending yet. |
| **After Phase 3** | Log, edit, delete purchases on a phone. **First day usable.** |
| **After Phase 4** | Month view + budgets. **Daily-driver usable.** |
| **After EAS APK (post–Phase 4)** | Fatime can install and hit “10+ transactions.” |

Phase 2 is invisible UI work: schema only.

## Slices (one commit each)

1. `categories` + RLS + default-category trigger on signup
2. `transactions` + RLS + indexes
3. `budgets` + `imports` + RLS
4. Advisors clean + generated TS types
5. TanStack Query hooks for categories/transactions (mocked tests)
6. `/cso` security review fixes

## Default categories (slice 1)

Created by trigger for every new `auth.users` row:

| name | color | icon |
|------|-------|------|
| Food | `#E85D04` | food |
| Transit | `#0077B6` | transit |
| Housing | `#6A4C93` | home |
| School | `#2A9D8F` | school |
| Entertainment | `#E9C46A` | fun |
| Shopping | `#F4A261` | shopping |
| Health | `#E76F51` | health |
| Other | `#6C757D` | other |

## Security

- RLS on every table: `auth.uid() = user_id`
- Trigger runs as `security definer` with locked `search_path`
- No service-role keys in the app
