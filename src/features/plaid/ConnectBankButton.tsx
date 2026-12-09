import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/theme/typography';

/** Native stub — Plaid Link needs an EAS development build (not Expo Go). */
export function ConnectBankButton() {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Connect bank (Plaid)</Text>
      <Text style={styles.body}>
        On phone, Plaid Link needs a custom EAS development build. Use the web app for Sandbox
        connect for now, or ask to wire the native SDK next.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: '#111111',
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
});
