import { Link, Redirect, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { ConnectBankButton } from '@/features/plaid/ConnectBankButton';
import { fonts } from '@/theme/typography';

export default function BanksScreen() {
  const { session, isLoading } = useAuth();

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
      <View style={styles.topBar}>
        <Link href={'/' as Href} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.back}>Back</Text>
          </Pressable>
        </Link>
        <Text style={styles.title}>Banks</Text>
        <Text style={styles.subtitle}>
          Link a Canadian account with Plaid. Charges (including Apple Pay) show up after the bank
          posts them — then we sync them in.
        </Text>
      </View>

      <View style={styles.body}>
        <ConnectBankButton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingTop: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { paddingHorizontal: 24, gap: 8, marginBottom: 16 },
  back: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 16 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 26,
    letterSpacing: -0.4,
    color: '#111111',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  body: { paddingHorizontal: 24 },
});
