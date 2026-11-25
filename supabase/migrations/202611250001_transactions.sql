-- Transactions table, RLS, and index on (user_id, occurred_on).
-- import_id is a bare uuid for now; the imports migration will add the FK.

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  occurred_on date not null,
  amount_cents integer not null,
  merchant_raw text not null default '',
  merchant_clean text,
  category_id uuid references public.categories (id) on delete set null,
  note text,
  source text not null,
  import_id uuid,
  dedupe_hash text not null,
  category_source text,
  model_suggested_category_id uuid references public.categories (id) on delete set null,
  model_confidence real,
  created_at timestamptz not null default now(),
  constraint transactions_source_check check (source in ('manual', 'csv')),
  constraint transactions_category_source_check check (
    category_source is null
    or category_source in ('user', 'rule', 'model')
  ),
  constraint transactions_model_confidence_check check (
    model_confidence is null
    or (model_confidence >= 0 and model_confidence <= 1)
  ),
  constraint transactions_user_dedupe_hash_key unique (user_id, dedupe_hash)
);

create index transactions_user_occurred_on_idx
  on public.transactions (user_id, occurred_on desc);

create index transactions_user_category_id_idx
  on public.transactions (user_id, category_id);

create index transactions_category_id_idx
  on public.transactions (category_id);

create index transactions_model_suggested_category_id_idx
  on public.transactions (model_suggested_category_id);

alter table public.transactions enable row level security;

create policy "Users can select own transactions"
  on public.transactions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own transactions"
  on public.transactions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.categories as c
        where c.id = category_id
          and c.user_id = (select auth.uid())
      )
    )
    and (
      model_suggested_category_id is null
      or exists (
        select 1
        from public.categories as c
        where c.id = model_suggested_category_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create policy "Users can update own transactions"
  on public.transactions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.categories as c
        where c.id = category_id
          and c.user_id = (select auth.uid())
      )
    )
    and (
      model_suggested_category_id is null
      or exists (
        select 1
        from public.categories as c
        where c.id = model_suggested_category_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create policy "Users can delete own transactions"
  on public.transactions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
