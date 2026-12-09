import { Link, Redirect, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { BudgetProgressList } from '@/features/budgets/BudgetProgressList';
import { buildBudgetProgress } from '@/features/budgets/budgetProgress';
import { MonthSpendDonut } from '@/features/budgets/MonthSpendDonut';
import {
  addMonths,
  formatMonthLabel,
  monthKeyFromDate,
  summarizeMonthSpendByCategory,
} from '@/features/budgets/monthSpend';
import { useBudgets } from '@/features/budgets/useBudgets';
import { useCategories } from '@/features/categories/useCategories';
import { groupTransactionsByDay } from '@/features/transactions/groupByDay';
import { useTransactions } from '@/features/transactions/useTransactions';
import { formatDisplayDate } from '@/lib/date';
import { formatCentsCad } from '@/lib/money';

export default function Index() {
  const { session, isLoading, signOut } = useAuth();
  const transactionsQuery = useTransactions();
  const categoriesQuery = useCategories();
  const [monthKey, setMonthKey] = useState(() => monthKeyFromDate(new Date()));
  const budgetsQuery = useBudgets(monthKey);

  const summary = useMemo(
    () =>
      summarizeMonthSpendByCategory(
        transactionsQuery.data ?? [],
        categoriesQuery.data ?? [],
        monthKey,
      ),
    [transactionsQuery.data, categoriesQuery.data, monthKey],
  );

  const budgetRows = useMemo(
    () =>
      buildBudgetProgress({
        categories: categoriesQuery.data ?? [],
        budgets: budgetsQuery.data ?? [],
        spendSlices: summary.slices,
      }),
    [categoriesQuery.data, budgetsQuery.data, summary.slices],
  );

  const categoryName = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((category) => [category.id, category.name])),
    [categoriesQuery.data],
  );

  const groups = useMemo(
    () =>
      groupTransactionsByDay(
        (transactionsQuery.data ?? []).filter((tx) => tx.occurred_on.startsWith(`${monthKey}-`)),
      ),
    [transactionsQuery.data, monthKey],
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator
          accessibilityLabel="Checking sign-in"
          color="#208AEF"
          testID="auth-loading"
        />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={groups}
        keyExtractor={(item) => item.occurredOn}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.title}>Pocket Ledger</Text>
                <Text style={styles.subtitle}>{session.user.email}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void signOut();
                }}
              >
                <Text style={styles.signOut}>Sign out</Text>
              </Pressable>
            </View>

            <View style={styles.monthRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                onPress={() => setMonthKey((current) => addMonths(current, -1))}
                style={styles.monthNav}
              >
                <Text style={styles.monthNavText}>‹</Text>
              </Pressable>
              <Text style={styles.monthLabel}>{formatMonthLabel(monthKey)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                onPress={() => setMonthKey((current) => addMonths(current, 1))}
                style={styles.monthNav}
              >
                <Text style={styles.monthNavText}>›</Text>
              </Pressable>
            </View>

            {transactionsQuery.isPending || categoriesQuery.isPending ? (
              <View style={styles.chartLoading}>
                <ActivityIndicator color="#208AEF" />
              </View>
            ) : (
              <MonthSpendDonut summary={summary} />
            )}

            <Text style={styles.sectionLabel}>Budgets</Text>
            <BudgetProgressList rows={budgetRows} />

            <View style={styles.navRow}>
              <Link href={`/budgets?month=${monthKey}` as Href} asChild>
                <Pressable accessibilityRole="button" style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Budgets</Text>
                </Pressable>
              </Link>
              <Link href={'/categories' as Href} asChild>
                <Pressable accessibilityRole="button" style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Categories</Text>
                </Pressable>
              </Link>
              <Link href={'/import' as Href} asChild>
                <Pressable accessibilityRole="button" style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Import</Text>
                </Pressable>
              </Link>
            </View>

            <Link href={'/add' as Href} asChild>
              <Pressable accessibilityRole="button" style={styles.addButton}>
                <Text style={styles.addButtonText}>Add purchase</Text>
              </Pressable>
            </Link>

            {transactionsQuery.isError ? (
              <Text style={styles.error}>Could not load transactions.</Text>
            ) : null}

            {!transactionsQuery.isPending && groups.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>No purchases this month</Text>
                <Text style={styles.emptyBody}>
                  Log one, or switch months to see earlier spending.
                </Text>
              </View>
            ) : (
              <Text style={styles.sectionLabel}>This month</Text>
            )}
          </View>
        }
        renderItem={({ item: group }) => (
          <View style={styles.dayGroup}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayLabel}>{formatDisplayDate(group.occurredOn)}</Text>
              <Text style={styles.dayTotal}>{formatCentsCad(group.totalCents)}</Text>
            </View>
            {group.items.map((tx) => (
              <Link key={tx.id} href={`/transaction/${tx.id}` as Href} asChild>
                <Pressable accessibilityRole="button" style={styles.row}>
                  <View style={styles.rowMain}>
                    <Text style={styles.merchant}>{tx.merchant_raw || 'Unknown'}</Text>
                    <Text style={styles.meta}>
                      {tx.category_id
                        ? (categoryName.get(tx.category_id) ?? 'Category')
                        : 'Uncategorized'}
                    </Text>
                  </View>
                  <Text style={styles.amount}>{formatCentsCad(tx.amount_cents)}</Text>
                </Pressable>
              </Link>
            ))}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 16,
  },
  headerBlock: {
    gap: 16,
    paddingTop: 16,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111111',
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
  },
  signOut: {
    color: '#208AEF',
    fontSize: 15,
    fontWeight: '600',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  monthNav: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#f3f4f6',
  },
  monthNavText: {
    fontSize: 28,
    lineHeight: 32,
    color: '#111111',
    fontWeight: '500',
  },
  monthLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111111',
  },
  chartLoading: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    backgroundColor: '#208AEF',
    borderRadius: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  navRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    minHeight: 40,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#111111',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111111',
    marginTop: 4,
  },
  empty: {
    paddingTop: 8,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111111',
  },
  emptyBody: {
    fontSize: 15,
    color: '#666666',
  },
  dayGroup: {
    gap: 8,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111111',
  },
  dayTotal: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666666',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
    gap: 12,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  merchant: {
    fontSize: 16,
    color: '#111111',
    fontWeight: '500',
  },
  meta: {
    fontSize: 13,
    color: '#888888',
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111111',
  },
  error: {
    color: '#9b1c1c',
  },
});
