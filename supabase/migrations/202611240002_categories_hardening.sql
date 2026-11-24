-- Harden categories: revoke RPC on the signup trigger fn; initplan-safe RLS.

revoke all on function public.handle_new_user_categories() from public;
revoke all on function public.handle_new_user_categories() from anon;
revoke all on function public.handle_new_user_categories() from authenticated;

drop policy "Users can select own categories" on public.categories;
drop policy "Users can insert own categories" on public.categories;
drop policy "Users can update own categories" on public.categories;
drop policy "Users can delete own categories" on public.categories;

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
