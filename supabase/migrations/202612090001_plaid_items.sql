-- Plaid linked Items + allow transactions.source = 'plaid'.
-- access_token is stored here but not granted to the authenticated role.

alter table public.transactions
  drop constraint transactions_source_check;

alter table public.transactions
  add constraint transactions_source_check
  check (source in ('manual', 'csv', 'plaid'));

create table public.plaid_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  access_token text not null,
  institution_id text,
  institution_name text,
  sync_cursor text,
  status text not null default 'active',
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plaid_items_item_id_key unique (item_id),
  constraint plaid_items_status_check check (status in ('active', 'error', 'revoked')),
  constraint plaid_items_access_token_not_blank check (char_length(trim(access_token)) > 0)
);

create index plaid_items_user_id_idx on public.plaid_items (user_id);

alter table public.plaid_items enable row level security;

-- Authenticated users may see their own link metadata, never the access_token column.
revoke all on table public.plaid_items from anon;
revoke all on table public.plaid_items from authenticated;

grant select (
  id,
  user_id,
  item_id,
  institution_id,
  institution_name,
  sync_cursor,
  status,
  last_synced_at,
  created_at,
  updated_at
) on table public.plaid_items to authenticated;

create policy "Users can select own plaid item metadata"
  on public.plaid_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Inserts/updates/deletes go through Edge Functions using the service role.
