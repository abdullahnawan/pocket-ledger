import type { MonthSpendSlice } from '@/features/budgets/monthSpend';
import type { Budget, Category } from '@/types';

export type BudgetProgressRow = {
  categoryId: string;
  name: string;
  color: string;
  limitCents: number;
  spentCents: number;
  /** 0–1+, may exceed 1 when over budget. */
  progress: number;
  overBudget: boolean;
};

/**
 * Join active categories with optional budget limits and spend for the month.
 * Categories without a budget are omitted (nothing to compare).
 */
export function buildBudgetProgress(input: {
  categories: Category[];
  budgets: Budget[];
  spendSlices: MonthSpendSlice[];
}): BudgetProgressRow[] {
  const spentByCategory = new Map(
    input.spendSlices
      .filter((slice) => slice.categoryId)
      .map((slice) => [slice.categoryId as string, slice.amountCents]),
  );

  const budgetByCategory = new Map(input.budgets.map((budget) => [budget.category_id, budget]));

  const rows: BudgetProgressRow[] = [];
  for (const category of input.categories) {
    const budget = budgetByCategory.get(category.id);
    if (!budget) {
      continue;
    }
    const spentCents = spentByCategory.get(category.id) ?? 0;
    const progress =
      budget.limit_cents === 0 ? (spentCents > 0 ? 1 : 0) : spentCents / budget.limit_cents;
    rows.push({
      categoryId: category.id,
      name: category.name,
      color: category.color,
      limitCents: budget.limit_cents,
      spentCents,
      progress,
      overBudget: spentCents > budget.limit_cents,
    });
  }

  return rows.sort((a, b) => a.name.localeCompare(b.name));
}
