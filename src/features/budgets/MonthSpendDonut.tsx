import { StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import type { MonthSpendSummary } from '@/features/budgets/monthSpend';
import { formatCentsCad } from '@/lib/money';

type Props = {
  summary: MonthSpendSummary;
};

function formatSharePercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function MonthSpendDonut({ summary }: Props) {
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
          radius={110}
          innerRadius={72}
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
        {summary.slices.map((slice) => (
          <View
            key={slice.categoryId ?? 'uncategorized'}
            style={styles.legendRow}
            accessibilityLabel={`${slice.name} ${formatSharePercent(slice.share)} ${formatCentsCad(slice.amountCents)}`}
          >
            <View style={[styles.swatch, { backgroundColor: slice.color }]} />
            <Text style={styles.legendName} numberOfLines={1}>
              {slice.name}
            </Text>
            <Text style={styles.legendShare}>{formatSharePercent(slice.share)}</Text>
            <Text style={styles.legendAmount}>{formatCentsCad(slice.amountCents)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 20,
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
    fontSize: 20,
    fontWeight: '700',
    color: '#111111',
  },
  centerHint: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  emptyRing: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 28,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCenterLabel: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111111',
  },
  emptyCenterHint: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  legend: {
    width: '100%',
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendName: {
    flex: 1,
    fontSize: 15,
    color: '#111111',
    fontWeight: '500',
  },
  legendShare: {
    fontSize: 14,
    color: '#666666',
    minWidth: 40,
    textAlign: 'right',
  },
  legendAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111111',
    minWidth: 72,
    textAlign: 'right',
  },
});
