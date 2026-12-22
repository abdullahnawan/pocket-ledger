import Constants from 'expo-constants';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { createPlaidLinkSession } from 'react-native-plaid-link-sdk';

import type { PlaidItemMeta } from '@/features/plaid/plaidApi';
import {
  useCreatePlaidLinkToken,
  useExchangePlaidPublicToken,
  usePlaidItems,
  useSyncPlaidTransactions,
} from '@/features/plaid/usePlaidItems';
import { fonts } from '@/theme/typography';

const isExpoGo = Constants.appOwnership === 'expo';

/**
 * Native Plaid Link via react-native-plaid-link-sdk.
 * Requires an EAS development build (not Expo Go).
 */
export function ConnectBankButton() {
  const itemsQuery = usePlaidItems();
  const createToken = useCreatePlaidLinkToken();
  const exchange = useExchangePlaidPublicToken();
  const sync = useSyncPlaidTransactions();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSync = useCallback(
    async (plaidItemId?: string) => {
      const result = await sync.mutateAsync(plaidItemId ? { plaidItemId } : undefined);
      const { added, modified, removed, skipped_duplicates } = result.totals;
      setMessage(
        `Synced: ${added} added, ${modified} updated, ${removed} removed` +
          (skipped_duplicates > 0 ? `, ${skipped_duplicates} duplicates skipped` : '') +
          '.',
      );
    },
    [sync],
  );

  const startLink = async () => {
    setError(null);
    setMessage(null);
    try {
      const token = await createToken.mutateAsync();
      const session = await createPlaidLinkSession({
        token,
        onSuccess: (success) => {
          void (async () => {
            try {
              const institution = success.metadata.institution;
              const item = await exchange.mutateAsync({
                publicToken: success.publicToken,
                institution: institution
                  ? {
                      institution_id: institution.id,
                      name: institution.name,
                    }
                  : undefined,
              });
              setMessage(`Connected ${item.institution_name ?? 'bank'}. Syncing…`);
              await runSync(item.id);
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Could not save the bank link.');
            }
          })();
        },
        onExit: () => {
          // User closed Link without linking — no error.
        },
        onEvent: () => {
          // Optional analytics hook; unused for now.
        },
      });
      await session.open();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start Plaid Link. Use an EAS development build (not Expo Go).',
      );
    }
  };

  if (isExpoGo) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>Connect bank (Plaid)</Text>
        <Text style={styles.body}>
          Expo Go cannot run native Plaid Link. Install a development build (`eas build --profile
          development`), then open this screen from that app.
        </Text>
      </View>
    );
  }

  const linked = itemsQuery.data ?? [];
  const busy = createToken.isPending || exchange.isPending || sync.isPending;

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() => {
          void startLink();
        }}
        disabled={busy}
      >
        {createToken.isPending || exchange.isPending ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Connect Canadian bank</Text>
        )}
      </Pressable>

      {linked.length > 0 ? (
        <>
          <View style={styles.list}>
            {linked.map((item: PlaidItemMeta) => (
              <Text key={item.id} style={styles.item}>
                {item.institution_name ?? item.item_id} · {item.status}
                {item.last_synced_at
                  ? ` · synced ${new Date(item.last_synced_at).toLocaleString()}`
                  : ''}
              </Text>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.secondary}
            onPress={() => {
              setError(null);
              void runSync().catch((err: unknown) => {
                setError(err instanceof Error ? err.message : 'Sync failed.');
              });
            }}
            disabled={busy}
          >
            {sync.isPending ? (
              <ActivityIndicator color="#111111" />
            ) : (
              <Text style={styles.secondaryText}>Sync transactions now</Text>
            )}
          </Pressable>
        </>
      ) : (
        <Text style={styles.hint}>Needs an EAS development build. Sandbox first.</Text>
      )}

      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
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
  secondary: {
    borderWidth: 1,
    borderColor: '#111111',
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: fonts.bodySemi,
    color: '#111111',
    fontSize: 15,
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
