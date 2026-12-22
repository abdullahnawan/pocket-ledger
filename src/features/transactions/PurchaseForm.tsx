import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/categories/useCategories';
import { useCreatePurchase, useUpdatePurchase } from '@/features/transactions/useTransactions';
import { todayLocalIsoDate } from '@/lib/date';
import { formatCentsCad } from '@/lib/money';
import { suggestCategoryForApp } from '@/ml/suggestCategoryForApp';
import { fonts } from '@/theme/typography';
import type { Category, Transaction } from '@/types';

type PurchaseFormProps = {
  mode: 'create' | 'edit';
  initial?: Transaction;
};

export function PurchaseForm({ mode, initial }: PurchaseFormProps) {
  const { session } = useAuth();
  const categoriesQuery = useCategories();
  const createPurchase = useCreatePurchase();
  const updatePurchase = useUpdatePurchase();

  const [digits, setDigits] = useState(() =>
    initial ? String(Math.abs(initial.amount_cents)) : '',
  );
  const [merchant, setMerchant] = useState(initial?.merchant_raw ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [occurredOn, setOccurredOn] = useState(initial?.occurred_on ?? todayLocalIsoDate());
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '');
  const [categoryTouched, setCategoryTouched] = useState(mode === 'edit');
  const [formError, setFormError] = useState<string | null>(null);

  const amountCents = digits === '' ? 0 : Number.parseInt(digits, 10);
  const categories: Category[] = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const suggestion = useMemo(
    () =>
      merchant.trim() && amountCents > 0
        ? suggestCategoryForApp(merchant, amountCents, categories)
        : null,
    [merchant, amountCents, categories],
  );

  const resolvedCategoryId =
    mode === 'create' && !categoryTouched && suggestion?.categoryId
      ? suggestion.categoryId
      : categoryId || (mode === 'create' ? (categories[0]?.id ?? '') : '');
  const selectedCategory = useMemo(
    () => categories.find((c: Category) => c.id === resolvedCategoryId) ?? null,
    [categories, resolvedCategoryId],
  );

  const submitting = createPurchase.isPending || updatePurchase.isPending;

  function onDigit(d: string) {
    setDigits((prev) => {
      const next = `${prev}${d}`.replace(/^0+(?=\d)/, '');
      return next.length > 9 ? prev : next;
    });
  }

  function onBackspace() {
    setDigits((prev) => prev.slice(0, -1));
  }

  async function onSave() {
    setFormError(null);
    if (!session?.user.id) {
      setFormError('You must be signed in.');
      return;
    }
    if (amountCents <= 0) {
      setFormError('Enter an amount.');
      return;
    }
    if (!merchant.trim()) {
      setFormError('Enter a merchant.');
      return;
    }
    if (!resolvedCategoryId) {
      setFormError('Pick a category.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredOn)) {
      setFormError('Use date format YYYY-MM-DD.');
      return;
    }

    try {
      if (mode === 'create') {
        const usedModel =
          Boolean(suggestion?.categoryId) && suggestion?.categoryId === resolvedCategoryId;
        await createPurchase.mutateAsync({
          userId: session.user.id,
          occurredOn,
          amountCents,
          merchantRaw: merchant,
          categoryId: resolvedCategoryId,
          note,
          occurrenceIndex: uniqueOccurrenceIndex(),
          modelSuggestedCategoryId: suggestion?.categoryId ?? null,
          modelConfidence: suggestion?.confidence ?? null,
          categorySource: usedModel ? 'model' : 'user',
        });
      } else if (initial) {
        await updatePurchase.mutateAsync({
          id: initial.id,
          patch: {
            amount_cents: amountCents,
            merchant_raw: merchant.trim(),
            category_id: resolvedCategoryId,
            note: note.trim() || null,
            occurred_on: occurredOn,
            category_source: 'user',
            model_suggested_category_id: suggestion?.categoryId ?? null,
            model_confidence: suggestion?.confidence ?? null,
          },
        });
      }
      router.replace('/');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save.');
    }
  }

  if (categoriesQuery.isPending) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#208AEF" />
        <Text style={styles.loadingText}>Loading categories…</Text>
      </View>
    );
  }

  if (categoriesQuery.isError) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>
          Could not load categories. Pull to refresh or sign out and back in.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.amount}>{formatCentsCad(amountCents)}</Text>

      <TextInput
        accessibilityLabel="Merchant"
        onChangeText={setMerchant}
        placeholder="Merchant"
        style={styles.input}
        testID="merchant-input"
        value={merchant}
      />

      {suggestion?.categoryId ? (
        <Text style={styles.suggestion} testID="category-suggestion">
          Suggested: {suggestion.categoryName} ({Math.round(suggestion.confidence * 100)}%)
        </Text>
      ) : null}

      {categories.length === 0 ? (
        <Text accessibilityRole="alert" style={styles.error}>
          No categories yet.
        </Text>
      ) : (
        <View style={styles.chipWrap} testID="category-list">
          {categories.map((category) => (
            <CategoryChip
              key={category.id}
              category={category}
              selected={selectedCategory?.id === category.id}
              onPress={() => {
                setCategoryTouched(true);
                setCategoryId(category.id);
              }}
            />
          ))}
        </View>
      )}

      <View style={styles.keypad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={key === '⌫' ? 'Backspace' : `Digit ${key}`}
            onPress={() => (key === '⌫' ? onBackspace() : onDigit(key === '00' ? '00' : key))}
            style={styles.key}
          >
            <Text style={styles.keyText}>{key}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.metaRow}>
        <TextInput
          accessibilityLabel="Date"
          autoCapitalize="none"
          onChangeText={setOccurredOn}
          placeholder="YYYY-MM-DD"
          style={[styles.input, styles.metaInput]}
          testID="date-input"
          value={occurredOn}
        />
        <TextInput
          accessibilityLabel="Note"
          onChangeText={setNote}
          placeholder="Note (optional)"
          style={[styles.input, styles.metaInput]}
          testID="note-input"
          value={note}
        />
      </View>

      {formError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {formError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={submitting}
        onPress={() => {
          void onSave();
        }}
        style={[styles.saveButton, submitting ? styles.saveDisabled : null]}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.saveText}>
            {mode === 'create' ? 'Save purchase' : 'Save changes'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

function uniqueOccurrenceIndex(): number {
  return Date.now();
}

function CategoryChip({
  category,
  selected,
  onPress,
}: {
  category: Category;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Category ${category.name}`}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : null]}
      testID={`category-${category.name}`}
    >
      <View style={[styles.swatch, { backgroundColor: category.color }]} />
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : null]} numberOfLines={1}>
        {category.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 8,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingText: {
    fontFamily: fonts.body,
    color: '#666666',
    fontSize: 15,
  },
  amount: {
    fontFamily: fonts.money,
    fontSize: 34,
    letterSpacing: 0,
    textAlign: 'center',
    color: '#111111',
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 6,
  },
  key: {
    width: '32%',
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: fonts.moneySemi,
    fontSize: 20,
    color: '#111111',
  },
  suggestion: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: '#208AEF',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: fonts.body,
    fontSize: 15,
    color: '#111111',
    minHeight: 40,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metaInput: {
    flex: 1,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#cccccc',
    backgroundColor: '#ffffff',
  },
  chipSelected: {
    borderColor: '#208AEF',
    backgroundColor: '#eef6ff',
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  chipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: '#111111',
  },
  chipTextSelected: {
    fontFamily: fonts.bodyBold,
    color: '#0b5cab',
  },
  error: {
    fontFamily: fonts.bodyMedium,
    color: '#9b1c1c',
    fontSize: 13,
  },
  saveButton: {
    marginTop: 'auto',
    backgroundColor: '#208AEF',
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDisabled: {
    opacity: 0.7,
  },
  saveText: {
    fontFamily: fonts.bodySemi,
    color: '#ffffff',
    fontSize: 16,
  },
});
