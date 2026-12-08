-- Budgets + imports tables, RLS, and transactions.import_id FK.

create table public.imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bank text not null,
  file_name text not null,
  row_count integer not null default 0,
  inserted_count integer not null default 0,
  skipped_count integer not null default 0,
  created_at timestamptz not null default now(),
  constraint imports_bank_not_blank check (char_length(trim(bank)) > 0),
  constraint imports_file_name_not_blank check (char_length(trim(file_name)) > 0),
  constraint imports_counts_non_negative check (
    row_count >= 0
    and inserted_count >= 0
    and skipped_count >= 0
  )
);

create index imports_user_id_created_at_idx
  on public.imports (user_id, created_at desc);

alter table public.imports enable row level security;

create policy "Users can select own imports"
  on public.imports
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own imports"
  on public.imports
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own imports"
  on public.imports
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own imports"
  on public.imports
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

alter table public.transactions
  add constraint transactions_import_id_fkey
  foreign key (import_id) references public.imports (id) on delete set null;

create index transactions_import_id_idx
  on public.transactions (import_id);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month date not null,
  limit_cents integer not null,
  created_at timestamptz not null default now(),
  constraint budgets_limit_cents_non_negative check (limit_cents >= 0),
  constraint budgets_month_is_first_of_month check (date_trunc('month', month)::date = month),
  constraint budgets_user_category_month_key unique (user_id, category_id, month)
);

create index budgets_user_month_idx
  on public.budgets (user_id, month desc);

create index budgets_category_id_idx
  on public.budgets (category_id);

alter table public.budgets enable row level security;

create policy "Users can select own budgets"
  on public.budgets
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own budgets"
  on public.budgets
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.categories as c
      where c.id = category_id
        and c.user_id = (select auth.uid())
    )
  );

create policy "Users can update own budgets"
  on public.budgets
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.categories as c
      where c.id = category_id
        and c.user_id = (select auth.uid())
    )
  );

create policy "Users can delete own budgets"
  on public.budgets
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
