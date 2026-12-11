import { Link, Redirect, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { MonthSpendDonut } from '@/features/budgets/MonthSpendDonut';
import { asOfIsoForMonth, dailySpendCentsForMonth } from '@/features/budgets/dailySpend';
import {
  addMonths,
  formatMonthLabel,
  monthKeyFromDate,
  summarizeMonthSpendByCategory,
} from '@/features/budgets/monthSpend';
import { useBudgets } from '@/features/budgets/useBudgets';
import { useCategories } from '@/features/categories/useCategories';
import { refreshHomeWithPlaid } from '@/features/plaid/refreshHomeWithPlaid';
import { usePlaidItems, useSyncPlaidTransactions } from '@/features/plaid/usePlaidItems';
import { groupTransactionsByDay } from '@/features/transactions/groupByDay';
import { useTransactions } from '@/features/transactions/useTransactions';
import { formatDisplayDate } from '@/lib/date';
import { formatCentsCad } from '@/lib/money';
import { flagAnomalies } from '@/ml/anomalies';
import { dismissAnomaly, getDismissedAnomalyIds } from '@/ml/dismissedAnomalies';
import { projectMonthEndSpend } from '@/ml/forecast';
import { fonts } from '@/theme/typography';
import type { Category, Transaction } from '@/types';

export default function Index() {
  const { session, isLoading, signOut } = useAuth();
  const transactionsQuery = useTransactions();
  const categoriesQuery = useCategories();
  const plaidItemsQuery = usePlaidItems();
  const syncPlaid = useSyncPlaidTransactions();
  const [monthKey, setMonthKey] = useState(() => monthKeyFromDate(new Date()));
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [dismissedTick, setDismissedTick] = useState(0);
  const budgetsQuery = useBudgets(monthKey);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshHomeWithPlaid({
        hasLinkedBank: (plaidItemsQuery.data?.length ?? 0) > 0,
        syncPlaid: () => syncPlaid.mutateAsync(undefined),
        refetchTransactions: async () => {
          await transactionsQuery.refetch();
        },
      });
    } finally {
      setRefreshing(false);
    }
  }, [plaidItemsQuery.data?.length, syncPlaid, transactionsQuery]);

  const summary = useMemo(
    () =>
      summarizeMonthSpendByCategory(
        transactionsQuery.data ?? [],
        categoriesQuery.data ?? [],
        monthKey,
      ),
    [transactionsQuery.data, categoriesQuery.data, monthKey],
  );

  const categoryName = useMemo(() => {
    const entries: [string, string][] = (categoriesQuery.data ?? []).map((category: Category) => [
      category.id,
      category.name,
    ]);
    return new Map<string, string>(entries);
  }, [categoriesQuery.data]);

  const groups = useMemo(
    () =>
      groupTransactionsByDay(
        (transactionsQuery.data ?? []).filter((tx: Transaction) =>
          tx.occurred_on.startsWith(`${monthKey}-`),
        ),
      ),
    [transactionsQuery.data, monthKey],
  );

  const projection = useMemo(() => {
    const daily = dailySpendCentsForMonth(transactionsQuery.data ?? [], monthKey);
    if (Object.keys(daily).length === 0) return null;
    const asOf = asOfIsoForMonth(monthKey, daily);
    return projectMonthEndSpend(daily, asOf);
  }, [transactionsQuery.data, monthKey]);

  const anomalyById = useMemo(() => {
    void dismissedTick;
    const monthTx = (transactionsQuery.data ?? []).filter((tx: Transaction) =>
      tx.occurred_on.startsWith(`${monthKey}-`),
    );
    const flags = flagAnomalies(
      monthTx.map((tx: Transaction) => ({
        id: tx.id,
        categoryId: tx.category_id,
        merchantClean: tx.merchant_clean ?? tx.merchant_raw,
        amountCents: tx.amount_cents,
      })),
      { dismissedIds: getDismissedAnomalyIds() },
    );
    return new Map(flags.map((f) => [f.transactionId, f]));
  }, [transactionsQuery.data, monthKey, dismissedTick]);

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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void onRefresh();
            }}
            tintColor="#208AEF"
            colors={['#208AEF']}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header} accessibilityLabel={`Pocket Ledger, ${session.user.email}`}>
              <Text style={styles.title}>Pocket Ledger</Text>
              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={menuOpen ? 'Close menu' : 'Open menu'}
                  onPress={() => setMenuOpen((open) => !open)}
                  hitSlop={8}
                  style={styles.menuButton}
                >
                  <Text style={styles.menuButtonText}>{menuOpen ? 'Close' : 'More'}</Text>
                </Pressable>
              </View>
            </View>

            {menuOpen ? (
              <View style={styles.menu} accessibilityLabel="More options">
                <Link href={`/budgets?month=${monthKey}` as Href} asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.menuItem}
                    onPress={() => setMenuOpen(false)}
                  >
                    <Text style={styles.menuItemText}>Budgets</Text>
                  </Pressable>
                </Link>
                <Link href={'/categories' as Href} asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.menuItem}
                    onPress={() => setMenuOpen(false)}
                  >
                    <Text style={styles.menuItemText}>Categories</Text>
                  </Pressable>
                </Link>
                <Link href={'/import' as Href} asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.menuItem}
                    onPress={() => setMenuOpen(false)}
                  >
                    <Text style={styles.menuItemText}>Import CSV</Text>
                  </Pressable>
                </Link>
                <Link href={'/banks' as Href} asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.menuItem}
                    onPress={() => setMenuOpen(false)}
                  >
                    <Text style={styles.menuItemText}>Connect bank</Text>
                  </Pressable>
                </Link>
                <Link href={'/insights' as Href} asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.menuItem}
                    onPress={() => setMenuOpen(false)}
                  >
                    <Text style={styles.menuItemText}>Insights</Text>
                  </Pressable>
                </Link>
                <Pressable
                  accessibilityRole="button"
                  style={styles.menuItem}
                  onPress={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                >
                  <Text style={[styles.menuItemText, styles.menuDanger]}>Sign out</Text>
                </Pressable>
              </View>
            ) : null}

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
              <MonthSpendDonut summary={summary} budgets={budgetsQuery.data ?? []} />
            )}

            {projection ? (
              <View style={styles.projectionCard} testID="month-end-projection">
                <Text style={styles.projectionLabel}>Projected month-end spend</Text>
                <Text style={styles.projectionAmount}>{formatCentsCad(projection.cents)}</Text>
                <Text style={styles.projectionHint}>{projection.explanation}</Text>
              </View>
            ) : null}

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
            {group.items.map((tx) => {
              const flag = anomalyById.get(tx.id);
              return (
                <View key={tx.id}>
                  <Link href={`/transaction/${tx.id}` as Href} asChild>
                    <Pressable accessibilityRole="button" style={styles.row}>
                      <View style={styles.rowMain}>
                        <Text style={styles.merchant}>{tx.merchant_raw || 'Unknown'}</Text>
                        <Text style={styles.meta}>
                          {tx.category_id
                            ? (categoryName.get(tx.category_id) ?? 'Category')
                            : 'Uncategorized'}
                          {flag ? ' · Unusual' : ''}
                        </Text>
                        {flag ? <Text style={styles.flagWhy}>{flag.explanation}</Text> : null}
                      </View>
                      <Text style={styles.amount}>{formatCentsCad(tx.amount_cents)}</Text>
                    </Pressable>
                  </Link>
                  {flag ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Dismiss unusual flag"
                      onPress={() => {
                        dismissAnomaly(tx.id);
                        setDismissedTick((n) => n + 1);
                      }}
                      style={styles.dismissFlag}
                    >
                      <Text style={styles.dismissFlagText}>Dismiss flag</Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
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
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  headerBlock: {
    gap: 10,
    paddingTop: 8,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 32,
  },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    letterSpacing: -0.3,
    color: '#111111',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuButton: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  menuButtonText: {
    fontFamily: fonts.bodySemi,
    color: '#208AEF',
    fontSize: 14,
  },
  menu: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  menuItem: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  menuItemText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    color: '#111111',
  },
  menuDanger: {
    color: '#9b1c1c',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  monthNav: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#f3f4f6',
  },
  monthNavText: {
    fontFamily: fonts.bodySemi,
    fontSize: 22,
    lineHeight: 26,
    color: '#111111',
  },
  monthLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    letterSpacing: -0.2,
    color: '#111111',
  },
  chartLoading: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectionCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
    padding: 12,
    gap: 4,
  },
  projectionLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: '#475569',
  },
  projectionAmount: {
    fontFamily: fonts.moneySemi,
    fontSize: 22,
    color: '#111111',
  },
  projectionHint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
  },
  addButton: {
    backgroundColor: '#208AEF',
    borderRadius: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontFamily: fonts.bodySemi,
    color: '#ffffff',
    fontSize: 16,
  },
  sectionLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    color: '#111111',
    marginTop: 4,
  },
  empty: {
    paddingTop: 8,
    gap: 8,
  },
  emptyTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: '#111111',
  },
  emptyBody: {
    fontFamily: fonts.body,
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
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: '#111111',
  },
  dayTotal: {
    fontFamily: fonts.moneySemi,
    fontSize: 14,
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
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    color: '#111111',
  },
  meta: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: '#888888',
  },
  flagWhy: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#b45309',
    marginTop: 2,
  },
  dismissFlag: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  dismissFlagText: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: '#208AEF',
  },
  amount: {
    fontFamily: fonts.moneySemi,
    fontSize: 16,
    color: '#111111',
  },
  error: {
    fontFamily: fonts.bodyMedium,
    color: '#9b1c1c',
  },
});
