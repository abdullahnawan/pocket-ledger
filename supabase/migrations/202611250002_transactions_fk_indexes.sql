-- Covering indexes for category FKs (advisor: unindexed_foreign_keys).
-- Safe to re-run if these were already created in 202611250001.

create index if not exists transactions_category_id_idx
  on public.transactions (category_id);

create index if not exists transactions_model_suggested_category_id_idx
  on public.transactions (model_suggested_category_id);
