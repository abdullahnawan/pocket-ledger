import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePlaidLink } from 'react-plaid-link';

import {
  useCreatePlaidLinkToken,
  useExchangePlaidPublicToken,
  usePlaidItems,
} from '@/features/plaid/usePlaidItems';
import { fonts } from '@/theme/typography';

/**
 * Web-only Plaid Link. Native needs an EAS development build +
 * react-native-plaid-link-sdk (not Expo Go).
 */
export function ConnectBankButton() {
  const itemsQuery = usePlaidItems();
  const createToken = useCreatePlaidLinkToken();
  const exchange = useExchangePlaidPublicToken();
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const openedForToken = useRef<string | null>(null);

  const onSuccess = useCallback(
    async (
      publicToken: string,
      metadata: { institution?: { institution_id: string; name: string } | null },
    ) => {
      setError(null);
      try {
        const item = await exchange.mutateAsync({
          publicToken,
          institution: metadata.institution
            ? {
                institution_id: metadata.institution.institution_id,
                name: metadata.institution.name,
              }
            : undefined,
        });
        setMessage(`Connected ${item.institution_name ?? 'bank'}. Sync comes next.`);
        setLinkToken(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not save the bank link.');
      }
    },
    [exchange],
  );

  const { open, ready } = usePlaidLink({
    token: linkToken ?? '',
    onSuccess: (public_token, metadata) => {
      if (!public_token) return;
      void onSuccess(public_token, {
        institution: metadata.institution
          ? {
              institution_id: metadata.institution.institution_id,
              name: metadata.institution.name,
            }
          : null,
      });
    },
    onExit: () => {
      setLinkToken(null);
    },
  });

  useEffect(() => {
    if (linkToken && ready && openedForToken.current !== linkToken) {
      openedForToken.current = linkToken;
      open();
    }
  }, [linkToken, ready, open]);

  const startLink = async () => {
    setError(null);
    setMessage(null);
    try {
      const token = await createToken.mutateAsync();
      setLinkToken(token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start Plaid Link. Add Sandbox keys to Supabase secrets.',
      );
    }
  };

  const linked = itemsQuery.data ?? [];

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() => {
          void startLink();
        }}
        disabled={createToken.isPending || exchange.isPending}
      >
        {createToken.isPending || exchange.isPending ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Connect Canadian bank</Text>
        )}
      </Pressable>

      {linked.length > 0 ? (
        <View style={styles.list}>
          {linked.map((item) => (
            <Text key={item.id} style={styles.item}>
              {item.institution_name ?? item.item_id} · {item.status}
            </Text>
          ))}
        </View>
      ) : (
        <Text style={styles.hint}>
          Uses Plaid Sandbox until you switch to Development/Production.
        </Text>
      )}

      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  button: {
    backgroundColor: '#111111',
    borderRadius: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: fonts.bodySemi,
    color: '#ffffff',
    fontSize: 16,
  },
  list: { gap: 4 },
  item: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: '#111111',
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: '#666666',
  },
  ok: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: '#166534',
  },
  error: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: '#9b1c1c',
  },
});
