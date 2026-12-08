import { Link, Redirect, type Href } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/categories/useCategories';
import { groupTransactionsByDay } from '@/features/transactions/groupByDay';
import { useTransactions } from '@/features/transactions/useTransactions';
import { formatDisplayDate } from '@/lib/date';
import { formatCentsCad } from '@/lib/money';

export default function Index() {
  const { session, isLoading, signOut } = useAuth();
  const transactionsQuery = useTransactions();
  const categoriesQuery = useCategories();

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

  const categoryName = new Map(
    (categoriesQuery.data ?? []).map((category) => [category.id, category.name]),
  );
  const groups = groupTransactionsByDay(transactionsQuery.data ?? []);

  return (
    <View style={styles.screen}>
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

      <Link href={'/add' as Href} asChild>
        <Pressable accessibilityRole="button" style={styles.addButton}>
          <Text style={styles.addButtonText}>Add purchase</Text>
        </Pressable>
      </Link>

      {transactionsQuery.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#208AEF" />
        </View>
      ) : null}

      {transactionsQuery.isError ? (
        <Text style={styles.error}>Could not load transactions.</Text>
      ) : null}

      {!transactionsQuery.isPending && groups.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No purchases yet</Text>
          <Text style={styles.emptyBody}>
            Log your first one — it should take under 10 seconds.
          </Text>
        </View>
      ) : null}

      <FlatList
        data={groups}
        keyExtractor={(item) => item.occurredOn}
        contentContainerStyle={styles.list}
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
    paddingTop: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingHorizontal: 24,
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
  addButton: {
    marginHorizontal: 24,
    marginTop: 16,
    marginBottom: 8,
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
  list: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 16,
  },
  empty: {
    paddingHorizontal: 24,
    paddingTop: 32,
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
    paddingHorizontal: 24,
    marginTop: 12,
  },
});
