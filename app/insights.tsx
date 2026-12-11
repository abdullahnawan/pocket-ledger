import { Link, Redirect, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { asOfIsoForMonth, dailySpendCentsForMonth } from '@/features/budgets/dailySpend';
import {
  formatMonthLabel,
  monthKeyFromDate,
  summarizeMonthSpendByCategory,
} from '@/features/budgets/monthSpend';
import { useBudgets } from '@/features/budgets/useBudgets';
import { useCategories } from '@/features/categories/useCategories';
import { useTransactions } from '@/features/transactions/useTransactions';
import { projectMonthEndSpend } from '@/ml/forecast';
import { generateInsights } from '@/ml/insights';
import { fonts } from '@/theme/typography';
import type { Budget } from '@/types';

export default function InsightsScreen() {
  const { session, isLoading } = useAuth();
  const [monthKey] = useState(() => monthKeyFromDate(new Date()));
  const transactionsQuery = useTransactions();
  const categoriesQuery = useCategories();
  const budgetsQuery = useBudgets(monthKey);

  const lines = useMemo(() => {
    const summary = summarizeMonthSpendByCategory(
      transactionsQuery.data ?? [],
      categoriesQuery.data ?? [],
      monthKey,
    );
    const daily = dailySpendCentsForMonth(transactionsQuery.data ?? [], monthKey);
    const projection =
      Object.keys(daily).length > 0
        ? projectMonthEndSpend(daily, asOfIsoForMonth(monthKey, daily)).cents
        : null;
    const budgetTotal = (budgetsQuery.data ?? []).reduce(
      (sum: number, b: Budget) => sum + b.limit_cents,
      0,
    );
    return generateInsights({
      monthLabel: formatMonthLabel(monthKey),
      totalCents: summary.totalCents,
      slices: summary.slices.map((s) => ({
        categoryName: s.name,
        cents: s.amountCents,
      })),
      projectedCents: projection,
      budgetTotalCents: budgetTotal > 0 ? budgetTotal : null,
    });
  }, [transactionsQuery.data, categoriesQuery.data, budgetsQuery.data, monthKey]);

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

  return (
    <View style={styles.screen}>
      <Link href={'/' as Href} asChild>
        <Pressable accessibilityRole="button">
          <Text style={styles.back}>Back</Text>
        </Pressable>
      </Link>
      <Text style={styles.title}>Insights</Text>
      <Text style={styles.sub}>{formatMonthLabel(monthKey)}</Text>
      {transactionsQuery.isPending ? (
        <ActivityIndicator color="#208AEF" />
      ) : (
        <View style={styles.list}>
          {lines.map((line) => (
            <Text key={line} style={styles.line}>
              {line}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', padding: 24, gap: 12 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  back: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 16 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 28,
    letterSpacing: -0.4,
    color: '#111111',
  },
  sub: { fontFamily: fonts.body, color: '#64748b', fontSize: 14 },
  list: { gap: 14, marginTop: 8 },
  line: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: '#111111',
  },
});
