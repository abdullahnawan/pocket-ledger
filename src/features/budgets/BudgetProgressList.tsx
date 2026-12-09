import { StyleSheet, Text, View } from 'react-native';

import type { BudgetProgressRow } from '@/features/budgets/budgetProgress';
import { formatCentsCad } from '@/lib/money';

type Props = {
  rows: BudgetProgressRow[];
};

export function BudgetProgressList({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <Text style={styles.empty}>
        No budgets set for this month yet. Open Budgets to add limits.
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {rows.map((row) => {
        const fill = Math.min(row.progress, 1);
        return (
          <View
            key={row.categoryId}
            style={styles.row}
            accessibilityLabel={`${row.name} ${formatCentsCad(row.spentCents)} of ${formatCentsCad(row.limitCents)}${row.overBudget ? ', over budget' : ''}`}
          >
            <View style={styles.header}>
              <View style={[styles.dot, { backgroundColor: row.color }]} />
              <Text style={styles.name}>{row.name}</Text>
              <Text style={[styles.amounts, row.overBudget ? styles.over : null]}>
                {formatCentsCad(row.spentCents)} / {formatCentsCad(row.limitCents)}
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${fill * 100}%`,
                    backgroundColor: row.overBudget ? '#9b1c1c' : row.color,
                  },
                ]}
              />
            </View>
            {row.overBudget ? <Text style={styles.overLabel}>Over budget</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 14, width: '100%' },
  empty: { fontSize: 14, color: '#666666' },
  row: { gap: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { flex: 1, fontSize: 15, fontWeight: '500', color: '#111111' },
  amounts: { fontSize: 13, color: '#666666', fontWeight: '600' },
  over: { color: '#9b1c1c' },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#e5e7eb',
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 5 },
  overLabel: { fontSize: 12, color: '#9b1c1c', fontWeight: '600' },
});
