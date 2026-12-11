import { suggestCategory } from '@/ml/categorizer';
import { normalizeMerchant } from '@/ml/normalize';

export type NamedCategory = { id: string; name: string };

export type AppCategorySuggestion = {
  categoryId: string | null;
  categoryName: string;
  confidence: number;
  merchantClean: string;
};

/** Map model label → user category id (case-insensitive name match). */
export function suggestCategoryForApp(
  merchantRaw: string,
  amountCents: number,
  categories: NamedCategory[],
): AppCategorySuggestion {
  const merchantClean = normalizeMerchant(merchantRaw);
  const suggestion = suggestCategory(merchantClean, amountCents);
  const match = categories.find(
    (c) => c.name.trim().toLowerCase() === suggestion.category.toLowerCase(),
  );
  return {
    categoryId: match?.id ?? null,
    categoryName: suggestion.category,
    confidence: suggestion.confidence,
    merchantClean,
  };
}
