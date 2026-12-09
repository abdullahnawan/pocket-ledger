import type { Database } from '@/types/database';

export type { Database, Json, Tables, TablesInsert, TablesUpdate } from '@/types/database';

export type Category = Database['public']['Tables']['categories']['Row'];
export type CategoryInsert = Database['public']['Tables']['categories']['Insert'];
export type CategoryUpdate = Database['public']['Tables']['categories']['Update'];

export type Transaction = Database['public']['Tables']['transactions']['Row'];
export type TransactionInsert = Database['public']['Tables']['transactions']['Insert'];
export type TransactionUpdate = Database['public']['Tables']['transactions']['Update'];

export type Budget = Database['public']['Tables']['budgets']['Row'];
export type BudgetInsert = Database['public']['Tables']['budgets']['Insert'];
export type BudgetUpdate = Database['public']['Tables']['budgets']['Update'];

export type Import = Database['public']['Tables']['imports']['Row'];
export type ImportInsert = Database['public']['Tables']['imports']['Insert'];
export type ImportUpdate = Database['public']['Tables']['imports']['Update'];

export type PlaidItem = Database['public']['Tables']['plaid_items']['Row'];
export type PlaidItemInsert = Database['public']['Tables']['plaid_items']['Insert'];
export type PlaidItemUpdate = Database['public']['Tables']['plaid_items']['Update'];
