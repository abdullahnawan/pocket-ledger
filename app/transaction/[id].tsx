import { Link, router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PurchaseForm } from '@/features/transactions/PurchaseForm';
import { useDeletePurchase, useTransaction } from '@/features/transactions/useTransactions';
import { fonts } from '@/theme/typography';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transactionQuery = useTransaction(id);
  const deletePurchase = useDeletePurchase();

  async function onDelete() {
    if (!id) {
      return;
    }
    await deletePurchase.mutateAsync(id);
    router.replace('/');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Link href="/" style={styles.back}>
          Back
        </Link>
        <Text style={styles.title}>Edit purchase</Text>
      </View>

      {transactionQuery.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#208AEF" />
        </View>
      ) : null}

      {transactionQuery.isError ? (
        <View style={styles.centered}>
          <Text style={styles.error}>Could not load this purchase.</Text>
        </View>
      ) : null}

      {transactionQuery.data ? (
        <>
          <PurchaseForm mode="edit" initial={transactionQuery.data} />
          <Pressable
            accessibilityRole="button"
            disabled={deletePurchase.isPending}
            onPress={() => {
              void onDelete();
            }}
            style={styles.deleteButton}
          >
            <Text style={styles.deleteText}>
              {deletePurchase.isPending ? 'Deleting…' : 'Delete purchase'}
            </Text>
          </Pressable>
        </>
      ) : null}

      {transactionQuery.data === null && !transactionQuery.isPending ? (
        <View style={styles.centered}>
          <Text style={styles.error}>Purchase not found.</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    minHeight: 40,
  },
  back: {
    fontFamily: fonts.bodySemi,
    color: '#208AEF',
    fontSize: 15,
  },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    letterSpacing: -0.2,
    color: '#111111',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  error: {
    color: '#9b1c1c',
    fontSize: 15,
  },
  deleteButton: {
    marginHorizontal: 16,
    marginBottom: 12,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#9b1c1c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#9b1c1c',
    fontSize: 16,
    fontWeight: '600',
  },
});
