import { suggestCategoryForApp } from '@/ml/suggestCategoryForApp';

describe('suggestCategoryForApp', () => {
  const categories = [
    { id: '1', name: 'Food' },
    { id: '2', name: 'Transport' },
    { id: '3', name: 'Bills' },
  ];

  it('maps model label to category id and cleans merchant', () => {
    const result = suggestCategoryForApp('SQ *TIM HORTONS #9 TORONTO ON', 450, categories);
    expect(result.merchantClean).toBe('tim hortons');
    expect(result.categoryName).toBe('Food');
    expect(result.categoryId).toBe('1');
    expect(result.confidence).toBeGreaterThan(0.5);
  });
});
