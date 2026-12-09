import { Link, Redirect, type Href, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useBudgets, useUpsertBudget } from '@/features/budgets/useBudgets';
import { monthKeyFromDate } from '@/features/budgets/monthSpend';
import { useCategories } from '@/features/categories/useCategories';
import { formatCentsCad, parseCadToCents } from '@/lib/money';
import { fonts } from '@/theme/typography';

export default function BudgetsScreen() {
  const { session, isLoading } = useAuth();
  const params = useLocalSearchParams<{ month?: string }>();
  const monthKey = typeof params.month === 'string' ? params.month : monthKeyFromDate(new Date());
  const categoriesQuery = useCategories();
  const budgetsQuery = useBudgets(monthKey);
  const upsertBudget = useUpsertBudget(monthKey);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const budgetByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const budget of budgetsQuery.data ?? []) {
      map.set(budget.category_id, budget.limit_cents);
    }
    return map;
  }, [budgetsQuery.data]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#208AEF" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/sign-in" />;
  }

  const categories = categoriesQuery.data ?? [];

  const onSave = async (categoryId: string) => {
    setError(null);
    const raw = drafts[categoryId];
    const existing = budgetByCategory.get(categoryId);
    const source =
      raw !== undefined
        ? raw
        : existing !== undefined
          ? formatCentsCad(existing).replace('$', '')
          : '';
    const cents = parseCadToCents(source.trim() || '0');
    if (cents === null || cents < 0) {
      setError('Enter a valid CAD amount.');
      return;
    }
    setSavingId(categoryId);
    try {
      await upsertBudget.mutateAsync({ categoryId, limitCents: cents });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[categoryId];
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save budget.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Link href={'/' as Href} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.back}>Back</Text>
          </Pressable>
        </Link>
        <Text style={styles.title}>Budgets</Text>
        <Text style={styles.subtitle}>Monthly limits for {monthKey}</Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {categoriesQuery.isPending || budgetsQuery.isPending ? (
        <ActivityIndicator color="#208AEF" style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const existing = budgetByCategory.get(item.id);
            const value =
              drafts[item.id] ?? (existing !== undefined ? (existing / 100).toFixed(2) : '');
            return (
              <View style={styles.row}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <View style={styles.rowMain}>
                  <Text style={styles.name}>{item.name}</Text>
                  <TextInput
                    value={value}
                    onChangeText={(text) => setDrafts((prev) => ({ ...prev, [item.id]: text }))}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    style={styles.input}
                    accessibilityLabel={`Budget for ${item.name}`}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void onSave(item.id);
                  }}
                  style={styles.saveBtn}
                  disabled={savingId === item.id}
                >
                  <Text style={styles.saveText}>{savingId === item.id ? '…' : 'Save'}</Text>
                </Pressable>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingTop: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { paddingHorizontal: 24, gap: 4, marginBottom: 12 },
  back: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 16 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 26,
    letterSpacing: -0.4,
    color: '#111111',
  },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: '#666666' },
  list: { paddingHorizontal: 24, paddingBottom: 32, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  rowMain: { flex: 1, gap: 6 },
  name: { fontSize: 15, fontWeight: '500', color: '#111111' },
  input: {
    borderWidth: 1,
    borderColor: '#dddddd',
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 16,
  },
  saveBtn: {
    backgroundColor: '#208AEF',
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { color: '#ffffff', fontWeight: '600' },
  error: { color: '#9b1c1c', paddingHorizontal: 24, marginBottom: 8 },
});
