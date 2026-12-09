import { Link, Redirect, type Href } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useImports } from '@/features/import/useImports';
import { fonts } from '@/theme/typography';

export default function ImportsHistoryScreen() {
  const { session, isLoading } = useAuth();
  const importsQuery = useImports();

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
        <Link href={'/import' as Href} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.back}>Back</Text>
          </Pressable>
        </Link>
        <Text style={styles.title}>Import history</Text>
      </View>

      {importsQuery.isPending ? (
        <ActivityIndicator color="#208AEF" style={{ marginTop: 24 }} />
      ) : null}

      {importsQuery.isError ? (
        <Text style={styles.error}>Could not load import history.</Text>
      ) : null}

      {!importsQuery.isPending && (importsQuery.data?.length ?? 0) === 0 ? (
        <Text style={styles.empty}>No imports yet.</Text>
      ) : null}

      <FlatList
        data={importsQuery.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.file}>{item.file_name}</Text>
            <Text style={styles.meta}>
              {item.bank} · {new Date(item.created_at).toLocaleString()}
            </Text>
            <Text style={styles.meta}>
              {item.inserted_count} added · {item.skipped_count} skipped · {item.row_count} rows
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingTop: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { paddingHorizontal: 24, gap: 8, marginBottom: 12 },
  back: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 16 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 26,
    letterSpacing: -0.4,
    color: '#111111',
  },
  list: { paddingHorizontal: 24, paddingBottom: 32, gap: 12 },
  row: {
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
  },
  file: { fontFamily: fonts.bodySemi, fontSize: 16, color: '#111111' },
  meta: { fontFamily: fonts.body, fontSize: 13, color: '#666666' },
  empty: { fontFamily: fonts.body, paddingHorizontal: 24, color: '#666666', fontSize: 15 },
  error: { fontFamily: fonts.bodyMedium, paddingHorizontal: 24, color: '#9b1c1c' },
});
