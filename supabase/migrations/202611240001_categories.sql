-- Categories table, RLS, and default rows for every new user.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null,
  icon text not null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  constraint categories_name_not_blank check (char_length(trim(name)) > 0)
);

create index categories_user_id_idx on public.categories (user_id);

alter table public.categories enable row level security;

create policy "Users can select own categories"
  on public.categories
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own categories"
  on public.categories
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own categories"
  on public.categories
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own categories"
  on public.categories
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.handle_new_user_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, name, color, icon)
  values
    (new.id, 'Food', '#E85D04', 'food'),
    (new.id, 'Transit', '#0077B6', 'transit'),
    (new.id, 'Housing', '#6A4C93', 'home'),
    (new.id, 'School', '#2A9D8F', 'school'),
    (new.id, 'Entertainment', '#E9C46A', 'fun'),
    (new.id, 'Shopping', '#F4A261', 'shopping'),
    (new.id, 'Health', '#E76F51', 'health'),
    (new.id, 'Other', '#6C757D', 'other');
  return new;
end;
$$;

revoke all on function public.handle_new_user_categories() from public;
revoke all on function public.handle_new_user_categories() from anon;
revoke all on function public.handle_new_user_categories() from authenticated;

create trigger on_auth_user_created_categories
  after insert on auth.users
  for each row
  execute function public.handle_new_user_categories();

-- Backfill defaults for anyone who signed up before this migration.
insert into public.categories (user_id, name, color, icon)
select
  u.id,
  d.name,
  d.color,
  d.icon
from auth.users as u
cross join (
  values
    ('Food', '#E85D04', 'food'),
    ('Transit', '#0077B6', 'transit'),
    ('Housing', '#6A4C93', 'home'),
    ('School', '#2A9D8F', 'school'),
    ('Entertainment', '#E9C46A', 'fun'),
    ('Shopping', '#F4A261', 'shopping'),
    ('Health', '#E76F51', 'health'),
    ('Other', '#6C757D', 'other')
) as d (name, color, icon)
where not exists (
  select 1
  from public.categories as c
  where c.user_id = u.id
);
