import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PurchaseForm } from '@/features/transactions/PurchaseForm';
import { fonts } from '@/theme/typography';

export default function AddPurchaseScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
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
});
