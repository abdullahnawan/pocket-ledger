import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/categories/useCategories';
import { useCreatePurchase, useUpdatePurchase } from '@/features/transactions/useTransactions';
import { todayLocalIsoDate } from '@/lib/date';
import { formatCentsCad } from '@/lib/money';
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
  const [formError, setFormError] = useState<string | null>(null);

  const amountCents = digits === '' ? 0 : Number.parseInt(digits, 10);
  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const resolvedCategoryId = categoryId || (mode === 'create' ? (categories[0]?.id ?? '') : '');
  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === resolvedCategoryId) ?? null,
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
        await createPurchase.mutateAsync({
          userId: session.user.id,
          occurredOn,
          amountCents,
          merchantRaw: merchant,
          categoryId: resolvedCategoryId,
          note,
          occurrenceIndex: uniqueOccurrenceIndex(),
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
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.amount}>{formatCentsCad(amountCents)}</Text>

      <Text style={styles.label}>Merchant</Text>
      <TextInput
        accessibilityLabel="Merchant"
        onChangeText={setMerchant}
        placeholder="Where did you spend?"
        style={styles.input}
        testID="merchant-input"
        value={merchant}
      />

      <Text style={styles.label}>Category</Text>
      {selectedCategory ? (
        <Text style={styles.selectedHint}>Selected: {selectedCategory.name}</Text>
      ) : (
        <Text style={styles.selectedHint}>Tap a category below</Text>
      )}

      {categories.length === 0 ? (
        <Text accessibilityRole="alert" style={styles.error}>
          No categories yet. Sign out, create a new account, or ask for a category backfill.
        </Text>
      ) : (
        <View style={styles.categoryList} testID="category-list">
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              selected={selectedCategory?.id === category.id}
              onPress={() => setCategoryId(category.id)}
            />
          ))}
        </View>
      )}

      <Text style={styles.label}>Amount</Text>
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

      <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
      <TextInput
        accessibilityLabel="Date"
        autoCapitalize="none"
        onChangeText={setOccurredOn}
        style={styles.input}
        testID="date-input"
        value={occurredOn}
      />

      <Text style={styles.label}>Note</Text>
      <TextInput
        accessibilityLabel="Note"
        onChangeText={setNote}
        placeholder="Optional"
        style={styles.input}
        testID="note-input"
        value={note}
      />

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
    </ScrollView>
  );
}

function uniqueOccurrenceIndex(): number {
  return Date.now();
}

function CategoryRow({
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
      style={[styles.categoryRow, selected ? styles.categoryRowSelected : null]}
      testID={`category-${category.name}`}
    >
      <View style={[styles.swatch, { backgroundColor: category.color }]} />
      <Text style={[styles.categoryName, selected ? styles.categoryNameSelected : null]}>
        {category.name}
      </Text>
      {selected ? <Text style={styles.checkmark}>✓</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 10,
    paddingBottom: 48,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingText: {
    color: '#666666',
    fontSize: 15,
  },
  amount: {
    fontSize: 40,
    fontWeight: '700',
    textAlign: 'center',
    color: '#111111',
    marginVertical: 8,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  key: {
    width: '30%',
    minHeight: 52,
    borderRadius: 10,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#111111',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111111',
    marginTop: 4,
  },
  selectedHint: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111111',
    minHeight: 48,
  },
  categoryList: {
    gap: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  categoryRowSelected: {
    borderColor: '#208AEF',
    backgroundColor: '#eef6ff',
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  categoryName: {
    flex: 1,
    fontSize: 16,
    color: '#111111',
    fontWeight: '500',
  },
  categoryNameSelected: {
    fontWeight: '700',
  },
  checkmark: {
    fontSize: 18,
    color: '#208AEF',
    fontWeight: '700',
  },
  error: {
    color: '#9b1c1c',
    fontSize: 14,
  },
  saveButton: {
    marginTop: 8,
    backgroundColor: '#208AEF',
    borderRadius: 10,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDisabled: {
    opacity: 0.7,
  },
  saveText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
