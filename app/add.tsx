import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PurchaseForm } from '@/features/transactions/PurchaseForm';

export default function AddPurchaseScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Link href="/" style={styles.back}>
          Back
        </Link>
        <Text style={styles.title}>Add purchase</Text>
      </View>
      <PurchaseForm mode="create" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 4,
  },
  back: {
    color: '#208AEF',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111111',
  },
});
