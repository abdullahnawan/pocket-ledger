import { supabase } from '@/lib/supabase';

export type PlaidItemMeta = {
  id: string;
  user_id: string;
  item_id: string;
  institution_id: string | null;
  institution_name: string | null;
  status: string;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function fetchPlaidItems(): Promise<PlaidItemMeta[]> {
  const { data, error } = await supabase
    .from('plaid_items')
    .select(
      'id, user_id, item_id, institution_id, institution_name, status, last_synced_at, created_at, updated_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as PlaidItemMeta[];
}

export async function createPlaidLinkToken(): Promise<string> {
  const { data, error } = await supabase.functions.invoke('plaid-create-link-token', {
    method: 'POST',
  });

  if (error) {
    throw error;
  }
  if (!data?.link_token || typeof data.link_token !== 'string') {
    throw new Error(data?.error ?? 'No link_token returned.');
  }
  return data.link_token;
}

export async function exchangePlaidPublicToken(input: {
  publicToken: string;
  institution?: { institution_id?: string; name?: string };
}): Promise<PlaidItemMeta> {
  const { data, error } = await supabase.functions.invoke('plaid-exchange-public-token', {
    body: {
      public_token: input.publicToken,
      institution: input.institution,
    },
  });

  if (error) {
    throw error;
  }
  if (!data?.item) {
    throw new Error(data?.error ?? 'Token exchange failed.');
  }
  return data.item as PlaidItemMeta;
}
