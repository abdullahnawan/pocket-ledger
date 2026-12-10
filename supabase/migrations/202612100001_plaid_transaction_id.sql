-- Track Plaid transaction ids so sync can update/remove rows without
-- breaking CSV dedupe via (user_id, dedupe_hash).

alter table public.transactions
  add column plaid_transaction_id text;

create unique index transactions_user_plaid_transaction_id_uidx
  on public.transactions (user_id, plaid_transaction_id)
  where plaid_transaction_id is not null;
