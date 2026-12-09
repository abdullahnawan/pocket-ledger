import { buildBudgetProgress } from '@/features/budgets/budgetProgress';
import type { Budget, Category } from '@/types';

const categories: Category[] = [
  {
    id: 'food',
    user_id: 'u1',
    name: 'Food',
    color: '#E85D04',
    icon: 'food',
    is_archived: false,
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'transit',
    user_id: 'u1',
    name: 'Transit',
    color: '#0077B6',
    icon: 'transit',
    is_archived: false,
    created_at: '2026-12-01T00:00:00Z',
  },
];

const budgets: Budget[] = [
  {
    id: 'b1',
    user_id: 'u1',
    category_id: 'food',
    month: '2026-12-01',
    limit_cents: 10000,
    created_at: '2026-12-01T00:00:00Z',
  },
];

describe('buildBudgetProgress', () => {
  it('marks over-budget when spend exceeds the limit', () => {
    const rows = buildBudgetProgress({
      categories,
      budgets,
      spendSlices: [
        {
          categoryId: 'food',
          name: 'Food',
          color: '#E85D04',
          amountCents: 12500,
          share: 1,
        },
      ],
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      categoryId: 'food',
      spentCents: 12500,
      limitCents: 10000,
      progress: 1.25,
      overBudget: true,
    });
  });

  it('omits categories without a budget', () => {
    const rows = buildBudgetProgress({
      categories,
      budgets,
      spendSlices: [],
    });
    expect(rows.map((row) => row.categoryId)).toEqual(['food']);
    expect(rows[0]?.overBudget).toBe(false);
    expect(rows[0]?.spentCents).toBe(0);
  });
});
