import { StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import type { MonthSpendSummary } from '@/features/budgets/monthSpend';
import { formatCentsCad } from '@/lib/money';
import { fonts } from '@/theme/typography';
import type { Budget } from '@/types';

type Props = {
  summary: MonthSpendSummary;
  budgets?: Budget[];
};

function formatSharePercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function MonthSpendDonut({ summary, budgets = [] }: Props) {
  const budgetByCategory = new Map(budgets.map((budget) => [budget.category_id, budget]));

  if (summary.totalCents === 0) {
    return (
      <View style={styles.emptyChart} accessibilityLabel="No spending this month">
        <View style={styles.emptyRing}>
          <Text style={styles.emptyCenterLabel}>$0.00</Text>
          <Text style={styles.emptyCenterHint}>this month</Text>
        </View>
      </View>
    );
  }

  const pieData = summary.slices.map((slice) => ({
    value: slice.amountCents,
    color: slice.color,
    text: formatSharePercent(slice.share),
  }));

  return (
    <View style={styles.wrap}>
      <View
        style={styles.chart}
        accessibilityLabel={`Spent ${formatCentsCad(summary.totalCents)} this month`}
      >
        <PieChart
          data={pieData}
          donut
          radius={115}
          innerRadius={76}
          strokeWidth={2}
          strokeColor="#ffffff"
          centerLabelComponent={() => (
            <View style={styles.centerLabel}>
              <Text style={styles.centerAmount}>{formatCentsCad(summary.totalCents)}</Text>
              <Text style={styles.centerHint}>spent</Text>
            </View>
          )}
        />
      </View>

      <View style={styles.legend}>
        {summary.slices.map((slice) => {
          const budget = slice.categoryId ? budgetByCategory.get(slice.categoryId) : undefined;
          const overBudget = budget ? slice.amountCents > budget.limit_cents : false;
          const progress = budget
            ? budget.limit_cents === 0
              ? slice.amountCents > 0
                ? 1
                : 0
              : slice.amountCents / budget.limit_cents
            : 0;

          return (
            <View
              key={slice.categoryId ?? 'uncategorized'}
              style={styles.legendRow}
              accessibilityLabel={
                budget
                  ? `${slice.name} ${formatCentsCad(slice.amountCents)} of ${formatCentsCad(budget.limit_cents)}${overBudget ? ', over budget' : ''}`
                  : `${slice.name} ${formatSharePercent(slice.share)} ${formatCentsCad(slice.amountCents)}`
              }
            >
              <View style={[styles.swatch, { backgroundColor: slice.color }]} />
              <View style={styles.legendBody}>
                <View style={styles.legendTop}>
                  <Text style={styles.legendName} numberOfLines={1}>
                    {slice.name}
                  </Text>
                  <Text style={[styles.legendAmount, overBudget ? styles.over : null]}>
                    {budget
                      ? `${formatCentsCad(slice.amountCents)} / ${formatCentsCad(budget.limit_cents)}`
                      : `${formatSharePercent(slice.share)} · ${formatCentsCad(slice.amountCents)}`}
                  </Text>
                </View>
                {budget ? (
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${Math.min(progress, 1) * 100}%`,
                          backgroundColor: overBudget ? '#9b1c1c' : slice.color,
                        },
                      ]}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
    alignItems: 'center',
  },
  chart: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerAmount: {
    fontFamily: fonts.display,
    fontSize: 20,
    letterSpacing: -0.4,
    color: '#111111',
  },
  centerHint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  emptyRing: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 28,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCenterLabel: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: '#111111',
  },
  emptyCenterHint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  legend: {
    width: '100%',
    gap: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendBody: {
    flex: 1,
    gap: 3,
  },
  legendTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendName: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: '#111111',
  },
  legendAmount: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: '#444444',
  },
  over: {
    color: '#9b1c1c',
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e5e7eb',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
