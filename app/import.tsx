import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Link, Redirect, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/categories/useCategories';
import { parseCsvText } from '@/features/import/genericParser';
import { BANK_PRESETS } from '@/features/import/presets';
import type { BankId, ColumnMapper, ParseCsvResult } from '@/features/import/types';
import { useConfirmImport } from '@/features/import/useImports';
import { formatCentsCad } from '@/lib/money';
import { suggestCategoryForApp } from '@/ml/suggestCategoryForApp';
import { fonts } from '@/theme/typography';

export default function ImportScreen() {
  const { session, isLoading } = useAuth();
  const categoriesQuery = useCategories();
  const confirmImport = useConfirmImport();

  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [bank, setBank] = useState<BankId | null>(null);
  const [mapper, setMapper] = useState<ColumnMapper | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const defaultCategoryId = categoriesQuery.data?.[0]?.id ?? null;
  const namedCategories = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((c: { id: string; name: string }) => ({
        id: c.id,
        name: c.name,
      })),
    [categoriesQuery.data],
  );

  const parsed: ParseCsvResult | null = useMemo(() => {
    if (!csvText) {
      return null;
    }
    return parseCsvText(csvText, {
      bank: bank ?? undefined,
      mapper: bank === 'generic' ? (mapper ?? undefined) : undefined,
    });
  }, [csvText, bank, mapper]);

  const previewRows = useMemo(() => parsed?.rows.slice(0, 40) ?? [], [parsed]);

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

  const pickFile = async () => {
    setError(null);
    setResultSummary(null);
    setBusy(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets?.[0]) {
        return;
      }
      const asset = picked.assets[0];
      const text = await new File(asset.uri).text();
      const detected = parseCsvText(text);
      setFileName(asset.name);
      setCsvText(text);
      setMapper(null);
      setBank((current) => current ?? detected.bank);
    } catch (err) {
      setCsvText(null);
      setError(err instanceof Error ? err.message : 'Could not read this CSV.');
    } finally {
      setBusy(false);
    }
  };

  const onConfirm = async () => {
    if (!parsed || !fileName) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const outcome = await confirmImport.mutateAsync({
        bank: parsed.bank,
        fileName,
        rows: parsed.validRows,
        categoryId: defaultCategoryId,
        categories: namedCategories,
      });
      setResultSummary(
        `${outcome.insertedCount} added, ${outcome.skippedCount} duplicates skipped.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Link href={'/' as Href} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.back}>Back</Text>
          </Pressable>
        </Link>
        <Text style={styles.title}>Import CSV</Text>
        <Link href={'/imports' as Href} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.historyLink}>History</Text>
          </Pressable>
        </Link>
      </View>

      <Text style={styles.label}>Bank</Text>
      <View style={styles.bankRow}>
        {BANK_PRESETS.map((preset) => (
          <Pressable
            key={preset.id}
            accessibilityRole="button"
            onPress={() => setBank(preset.id)}
            style={[styles.bankChip, bank === preset.id ? styles.bankChipOn : null]}
          >
            <Text style={styles.bankChipText}>{preset.label}</Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => setBank('generic')}
          style={[styles.bankChip, bank === 'generic' ? styles.bankChipOn : null]}
        >
          <Text style={styles.bankChipText}>Generic</Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        style={styles.primaryBtn}
        onPress={() => {
          void pickFile();
        }}
        disabled={busy}
      >
        <Text style={styles.primaryBtnText}>{busy ? 'Working…' : 'Pick CSV file'}</Text>
      </Pressable>

      {fileName ? <Text style={styles.meta}>File: {fileName}</Text> : null}
      {parsed ? (
        <Text style={styles.meta}>
          {parsed.bank} · {parsed.validRows.length} valid / {parsed.rows.length} rows
        </Text>
      ) : null}

      {bank === 'generic' && parsed ? (
        <View style={styles.mapper}>
          <Text style={styles.label}>Map columns</Text>
          {(['date', 'description', 'amount'] as const).map((field) => (
            <View key={field} style={styles.mapField}>
              <Text style={styles.mapLabel}>{field}</Text>
              <View style={styles.bankRow}>
                {parsed.headers.map((header) => {
                  const selected =
                    field === 'date'
                      ? mapper?.date === header
                      : field === 'description'
                        ? mapper?.description === header
                        : mapper?.amount === header;
                  return (
                    <Pressable
                      key={`${field}-${header}`}
                      accessibilityRole="button"
                      onPress={() =>
                        setMapper((prev) => ({
                          date: prev?.date ?? '',
                          description: prev?.description ?? '',
                          amount: prev?.amount,
                          [field]: header,
                        }))
                      }
                      style={[styles.bankChip, selected ? styles.bankChipOn : null]}
                    >
                      <Text style={styles.bankChipText}>{header}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {resultSummary ? <Text style={styles.success}>{resultSummary}</Text> : null}

      {parsed ? (
        <>
          <Pressable
            accessibilityRole="button"
            style={[styles.primaryBtn, styles.confirmBtn]}
            onPress={() => {
              void onConfirm();
            }}
            disabled={busy || parsed.validRows.length === 0}
          >
            <Text style={styles.primaryBtnText}>Confirm import</Text>
          </Pressable>

          <FlatList
            data={previewRows}
            keyExtractor={(item) => String(item.rowNumber)}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<Text style={styles.section}>Preview</Text>}
            renderItem={({ item }) => {
              const suggestion =
                item.errors.length === 0 && item.amountCents !== null
                  ? suggestCategoryForApp(item.merchantRaw, item.amountCents, namedCategories)
                  : null;
              return (
                <View style={[styles.row, item.errors.length ? styles.rowBad : null]}>
                  <Text style={styles.rowMain}>
                    #{item.rowNumber} {item.merchantRaw || '(no merchant)'}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {item.occurredOn ?? '—'} ·{' '}
                    {item.amountCents === null ? '—' : formatCentsCad(item.amountCents)}
                    {suggestion?.categoryId
                      ? ` · ${suggestion.categoryName} (${Math.round(suggestion.confidence * 100)}%)`
                      : ''}
                  </Text>
                  {item.errors.length ? (
                    <Text style={styles.rowError}>{item.errors.join(', ')}</Text>
                  ) : null}
                </View>
              );
            }}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingTop: 16, paddingHorizontal: 24 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { gap: 8, marginBottom: 12 },
  back: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 16 },
  historyLink: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 15 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 26,
    letterSpacing: -0.4,
    color: '#111111',
  },
  label: { fontSize: 14, fontWeight: '600', color: '#333333', marginBottom: 8 },
  bankRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  bankChip: {
    backgroundColor: '#f3f4f6',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bankChipOn: { backgroundColor: '#dbeafe' },
  bankChipText: { fontWeight: '600', color: '#111111', fontSize: 13 },
  primaryBtn: {
    backgroundColor: '#208AEF',
    borderRadius: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmBtn: { backgroundColor: '#16a34a' },
  primaryBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 16 },
  meta: { fontSize: 14, color: '#666666', marginBottom: 4 },
  mapper: { marginBottom: 8 },
  mapField: { marginBottom: 8 },
  mapLabel: { fontSize: 13, color: '#666666', marginBottom: 4, textTransform: 'capitalize' },
  error: { color: '#9b1c1c', marginVertical: 8 },
  success: { color: '#166534', marginVertical: 8, fontWeight: '600' },
  section: { fontSize: 15, fontWeight: '600', marginBottom: 8, color: '#111111' },
  list: { paddingBottom: 40, gap: 8 },
  row: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
    gap: 2,
  },
  rowBad: { backgroundColor: '#fef2f2' },
  rowMain: { fontSize: 15, color: '#111111', fontWeight: '500' },
  rowMeta: { fontSize: 13, color: '#666666' },
  rowError: { fontSize: 12, color: '#9b1c1c' },
});
